package com.training.management.auth;

public record UserListFilter(
        Role role,
        Boolean active,
        String search
) {
}
