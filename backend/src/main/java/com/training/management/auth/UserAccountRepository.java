package com.training.management.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface UserAccountRepository extends JpaRepository<UserAccount, Long> {

    interface UserAccountProjection {
        Long getId();
        String getUsername();
        String getEmail();
        String getFullName();
        String getRole();
        boolean isActive();
        Long getInstructorId();
        Long getStudentId();
        Instant getCreatedAt();
        Instant getUpdatedAt();
    }

    Optional<UserAccount> findByUsernameIgnoreCase(String username);

    Optional<UserAccount> findByEmailIgnoreCase(String email);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    @Query(value = """
            SELECT id FROM users
            WHERE role = 'TRAINING_ADMIN' AND active = TRUE
            ORDER BY id ASC
            FOR UPDATE
            """, nativeQuery = true)
    List<Long> lockActiveTrainingAdminIds();

    @Modifying
    @Query(value = """
            UPDATE instructors SET active = :active, updated_at = :now
            WHERE user_id = :userId
            """, nativeQuery = true)
    int syncInstructorActive(
            @Param("userId") Long userId,
            @Param("active") boolean active,
            @Param("now") Instant now
    );

    @Modifying
    @Query(value = """
            UPDATE students SET status = :status, updated_at = :now
            WHERE user_id = :userId
            """, nativeQuery = true)
    int syncStudentStatus(
            @Param("userId") Long userId,
            @Param("status") String status,
            @Param("now") Instant now
    );

    @Query(value = """
            SELECT u.id AS id,
                   u.username AS username,
                   u.email AS email,
                   u.full_name AS fullName,
                   u.role AS role,
                   u.active AS active,
                   i.id AS instructorId,
                   s.id AS studentId,
                   u.created_at AS createdAt,
                   u.updated_at AS updatedAt
            FROM users u
            LEFT JOIN instructors i ON i.user_id = u.id
            LEFT JOIN students s ON s.user_id = u.id
            WHERE (CAST(:role AS TEXT) IS NULL OR u.role = CAST(:role AS TEXT))
              AND (CAST(:active AS BOOLEAN) IS NULL OR u.active = CAST(:active AS BOOLEAN))
              AND (CAST(:searchPattern AS TEXT) IS NULL OR (
                    LOWER(u.username) LIKE CAST(:searchPattern AS TEXT) ESCAPE '\\'
                 OR LOWER(u.email) LIKE CAST(:searchPattern AS TEXT) ESCAPE '\\'
                 OR LOWER(u.full_name) LIKE CAST(:searchPattern AS TEXT) ESCAPE '\\'
              ))
            ORDER BY u.created_at DESC, u.id DESC
            """, nativeQuery = true)
    List<UserAccountProjection> searchWithProfiles(
            @Param("role") String role,
            @Param("active") Boolean active,
            @Param("searchPattern") String searchPattern
    );

    @Query(value = "SELECT id FROM instructors WHERE user_id = :userId", nativeQuery = true)
    Optional<Long> findInstructorIdByUserId(@Param("userId") Long userId);

    @Query(value = "SELECT id FROM students WHERE user_id = :userId", nativeQuery = true)
    Optional<Long> findStudentIdByUserId(@Param("userId") Long userId);

    @Query(value = """
            INSERT INTO instructors (user_id, active, created_at, updated_at)
            VALUES (:userId, :active, :now, :now)
            ON CONFLICT (user_id) DO UPDATE SET updated_at = instructors.updated_at
            RETURNING id
            """, nativeQuery = true)
    Long provisionInstructorProfile(
            @Param("userId") Long userId,
            @Param("active") boolean active,
            @Param("now") Instant now
    );

    @Query(value = """
            INSERT INTO students (user_id, status, created_at, updated_at)
            VALUES (:userId, :status, :now, :now)
            ON CONFLICT (user_id) DO UPDATE SET updated_at = students.updated_at
            RETURNING id
            """, nativeQuery = true)
    Long provisionStudentProfile(
            @Param("userId") Long userId,
            @Param("status") String status,
            @Param("now") Instant now
    );
}
