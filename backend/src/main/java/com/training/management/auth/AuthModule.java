package com.training.management.auth;

import com.training.management.common.DomainException;
import com.training.management.common.ErrorCode;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthModule {

    // Independent BCrypt hash used only to equalize timing when identifier is not found
    private static final String DUMMY_BCRYPT_HASH =
            "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenCodec tokenCodec;

    AuthModule(
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder,
            TokenCodec tokenCodec
    ) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenCodec = tokenCodec;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String normalizedIdentifier = request.identifier().trim();
        UserAccount user = findByIdentifier(normalizedIdentifier);

        String hashToCheck = user != null ? user.getPasswordHash() : DUMMY_BCRYPT_HASH;
        boolean passwordMatches = passwordEncoder.matches(request.password(), hashToCheck);
        if (user == null || !passwordMatches) {
            throw new DomainException(HttpStatus.UNAUTHORIZED, ErrorCode.INVALID_CREDENTIALS, "Invalid username/email or password");
        }

        if (!user.isActive()) {
            throw new DomainException(HttpStatus.UNAUTHORIZED, ErrorCode.ACCOUNT_DISABLED, "User account is deactivated");
        }

        String token = tokenCodec.issueToken(user);
        return new LoginResponse(token, "Bearer", tokenCodec.getExpirationSeconds(), toCurrentUser(user));
    }

    @Transactional(readOnly = true)
    public CurrentUserResponse getCurrentUser(AuthenticatedUser currentUser) {
        if (currentUser == null) {
            throw new DomainException(HttpStatus.UNAUTHORIZED, ErrorCode.UNAUTHORIZED, "Authentication required");
        }
        return toCurrentUser(
                currentUser.userId(),
                currentUser.username(),
                currentUser.email(),
                currentUser.fullName(),
                currentUser.role(),
                true
        );
    }

    private CurrentUserResponse toCurrentUser(UserAccount user) {
        return toCurrentUser(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                user.getRole(),
                user.isActive()
        );
    }

    private CurrentUserResponse toCurrentUser(
            Long userId,
            String username,
            String email,
            String fullName,
            Role role,
            boolean active
    ) {
        Long instructorId = role == Role.INSTRUCTOR
                ? userAccountRepository.findInstructorIdByUserId(userId).orElse(null)
                : null;
        Long studentId = role == Role.STUDENT
                ? userAccountRepository.findStudentIdByUserId(userId).orElse(null)
                : null;

        return new CurrentUserResponse(
                userId,
                username,
                email,
                fullName,
                role,
                active,
                instructorId,
                studentId
        );
    }

    private UserAccount findByIdentifier(String normalizedIdentifier) {
        if (normalizedIdentifier.contains("@")) {
            return userAccountRepository.findByEmailIgnoreCase(normalizedIdentifier)
                    .or(() -> userAccountRepository.findByUsernameIgnoreCase(normalizedIdentifier))
                    .orElse(null);
        }
        return userAccountRepository.findByUsernameIgnoreCase(normalizedIdentifier)
                .or(() -> userAccountRepository.findByEmailIgnoreCase(normalizedIdentifier))
                .orElse(null);
    }
}
