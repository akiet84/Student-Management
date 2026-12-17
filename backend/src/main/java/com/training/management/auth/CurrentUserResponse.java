package com.training.management.auth;

public record CurrentUserResponse(
        Long id,
        String username,
        String email,
        String fullName,
        Role role,
        boolean active,
        Long instructorId,
        Long studentId
) {
}
