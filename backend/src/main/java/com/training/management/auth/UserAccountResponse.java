package com.training.management.auth;

import java.time.Instant;

public record UserAccountResponse(
        Long id,
        String username,
        String email,
        String fullName,
        Role role,
        boolean active,
        Long instructorId,
        Long studentId,
        Instant createdAt,
        Instant updatedAt
) {
}
