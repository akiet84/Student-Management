package com.training.management.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserAccountRepository extends JpaRepository<UserAccount, Long> {

    Optional<UserAccount> findByUsernameIgnoreCase(String username);

    Optional<UserAccount> findByEmailIgnoreCase(String email);

    @Query(value = "SELECT id FROM instructors WHERE user_id = :userId", nativeQuery = true)
    Optional<Long> findInstructorIdByUserId(@Param("userId") Long userId);

    @Query(value = "SELECT id FROM students WHERE user_id = :userId", nativeQuery = true)
    Optional<Long> findStudentIdByUserId(@Param("userId") Long userId);
}
