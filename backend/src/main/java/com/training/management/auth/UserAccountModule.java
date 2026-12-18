package com.training.management.auth;

import com.training.management.common.ApiErrorResponse;
import com.training.management.common.DomainException;
import com.training.management.common.ErrorCode;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Locale;

@Service
public class UserAccountModule {

    private static final int MIN_PASSWORD_LENGTH = 8;
    private static final int MAX_PASSWORD_UTF8_BYTES = 72;

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    UserAccountModule(
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder,
            Clock clock
    ) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<UserAccountResponse> listUsers(UserListFilter filter) {
        UserListFilter effectiveFilter = filter == null ? new UserListFilter(null, null, null) : filter;
        String roleFilter = effectiveFilter.role() == null ? null : effectiveFilter.role().name();
        String searchPattern = toSearchPattern(effectiveFilter.search());

        return userAccountRepository.searchWithProfiles(roleFilter, effectiveFilter.active(), searchPattern)
                .stream()
                .map(row -> new UserAccountResponse(
                        row.getId(),
                        row.getUsername(),
                        row.getEmail(),
                        row.getFullName(),
                        Role.valueOf(row.getRole()),
                        row.isActive(),
                        row.getInstructorId(),
                        row.getStudentId(),
                        row.getCreatedAt(),
                        row.getUpdatedAt()
                ))
                .toList();
    }

    @Transactional
    public UserAccountResponse createUser(CreateUserRequest request) {
        String normalizedUsername = request.username().trim();
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        String normalizedFullName = request.fullName().trim();
        validatePasswordPolicy(request.password());
        boolean active = request.active() == null || request.active();

        if (userAccountRepository.existsByUsernameIgnoreCase(normalizedUsername)) {
            throw conflictException("username", "Username already exists");
        }
        if (userAccountRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw conflictException("email", "Email already exists");
        }

        Instant now = Instant.now(clock);
        UserAccount created = saveAndFlushTranslatingConflict(UserAccount.create(
                normalizedUsername,
                normalizedEmail,
                passwordEncoder.encode(request.password()),
                normalizedFullName,
                request.role(),
                active,
                now
        ));

        Long instructorId = null;
        Long studentId = null;
        if (created.getRole() == Role.INSTRUCTOR) {
            instructorId = userAccountRepository.provisionInstructorProfile(created.getId(), active, now);
        } else if (created.getRole() == Role.STUDENT) {
            studentId = userAccountRepository.provisionStudentProfile(
                    created.getId(),
                    active ? "ACTIVE" : "INACTIVE",
                    now
            );
        }

        return toResponse(created, instructorId, studentId);
    }

    @Transactional
    public UserAccountResponse updateUser(Long userId, UpdateUserRequest request, AuthenticatedUser actor) {
        UserAccount user = userAccountRepository.findById(userId)
                .orElseThrow(() -> new DomainException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.NOT_FOUND,
                        "User account not found"
                ));

        if (request.password() != null) {
            validatePasswordPolicy(request.password());
        }

        boolean targetActive = Boolean.TRUE.equals(request.active());
        if (actor != null && actor.userId().equals(userId) && !targetActive) {
            throw conflictException("active", "Cannot deactivate your own account");
        }

        if (user.getRole() == Role.TRAINING_ADMIN && user.isActive() && !targetActive) {
            List<Long> activeAdminIds = userAccountRepository.lockActiveTrainingAdminIds();
            long remainingActiveAdmins = activeAdminIds.stream()
                    .filter(id -> !id.equals(userId))
                    .count();
            if (remainingActiveAdmins == 0) {
                throw conflictException("active", "Cannot deactivate the last active Training Admin");
            }
        }

        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        String normalizedFullName = request.fullName().trim();

        if (userAccountRepository.existsByEmailIgnoreCaseAndIdNot(normalizedEmail, userId)) {
            throw conflictException("email", "Email already exists");
        }

        boolean activeChanged = user.isActive() != targetActive;
        Instant now = Instant.now(clock);
        String newPasswordHash = request.password() == null
                ? null
                : passwordEncoder.encode(request.password());

        user.updateDetails(normalizedEmail, normalizedFullName, targetActive, newPasswordHash, now);
        UserAccount saved = saveAndFlushTranslatingConflict(user);

        if (activeChanged) {
            if (saved.getRole() == Role.INSTRUCTOR) {
                userAccountRepository.syncInstructorActive(saved.getId(), targetActive, now);
            } else if (saved.getRole() == Role.STUDENT) {
                userAccountRepository.syncStudentStatus(saved.getId(), targetActive ? "ACTIVE" : "INACTIVE", now);
            }
        }

        Long instructorId = saved.getRole() == Role.INSTRUCTOR
                ? userAccountRepository.findInstructorIdByUserId(saved.getId()).orElse(null)
                : null;
        Long studentId = saved.getRole() == Role.STUDENT
                ? userAccountRepository.findStudentIdByUserId(saved.getId()).orElse(null)
                : null;

        return toResponse(saved, instructorId, studentId);
    }

    private UserAccount saveAndFlushTranslatingConflict(UserAccount account) {
        try {
            return userAccountRepository.saveAndFlush(account);
        } catch (DataIntegrityViolationException ex) {
            String message = extractFullExceptionMessage(ex);
            if (message.contains("uq_users_username_lower")) {
                throw conflictException("username", "Username already exists");
            }
            if (message.contains("uq_users_email_lower")) {
                throw conflictException("email", "Email already exists");
            }
            throw ex;
        }
    }

    private static void validatePasswordPolicy(String password) {
        if (password == null || password.isBlank()) {
            throw validationException("password", "Password cannot be blank");
        }
        if (password.length() < MIN_PASSWORD_LENGTH) {
            throw validationException("password", "Password must be at least 8 characters");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_UTF8_BYTES) {
            throw validationException("password", "Password must not exceed 72 UTF-8 bytes");
        }
    }

    private static String toSearchPattern(String rawSearch) {
        if (rawSearch == null) {
            return null;
        }
        String trimmed = rawSearch.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        String escaped = trimmed
                .toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return "%" + escaped + "%";
    }

    private static UserAccountResponse toResponse(UserAccount user, Long instructorId, Long studentId) {
        return new UserAccountResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                user.getRole(),
                user.isActive(),
                instructorId,
                studentId,
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }

    private static DomainException validationException(String field, String message) {
        return new DomainException(
                HttpStatus.BAD_REQUEST,
                ErrorCode.VALIDATION_ERROR,
                "Request validation failed",
                List.of(new ApiErrorResponse.FieldErrorDetail(field, message))
        );
    }

    private static DomainException conflictException(String field, String message) {
        return new DomainException(
                HttpStatus.CONFLICT,
                ErrorCode.CONFLICT,
                message,
                List.of(new ApiErrorResponse.FieldErrorDetail(field, message))
        );
    }

    private static String extractFullExceptionMessage(Throwable throwable) {
        StringBuilder sb = new StringBuilder();
        Throwable current = throwable;
        while (current != null) {
            if (current.getMessage() != null) {
                sb.append(current.getMessage().toLowerCase(Locale.ROOT)).append(' ');
            }
            current = current.getCause();
        }
        return sb.toString();
    }
}
