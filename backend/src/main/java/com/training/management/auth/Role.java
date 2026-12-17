package com.training.management.auth;

public enum Role {
    TRAINING_ADMIN,
    INSTRUCTOR,
    STUDENT,
    TRAINING_MANAGER;

    public String authority() {
        return "ROLE_" + name();
    }
}
