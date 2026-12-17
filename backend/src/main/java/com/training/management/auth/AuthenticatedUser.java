package com.training.management.auth;

import java.security.Principal;

public record AuthenticatedUser(
        Long userId,
        String username,
        String email,
        String fullName,
        Role role
) implements Principal {

    public static AuthenticatedUser from(UserAccount user) {
        return new AuthenticatedUser(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                user.getRole()
        );
    }

    @Override
    public String getName() {
        return username;
    }
}
