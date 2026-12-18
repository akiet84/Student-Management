package com.training.management.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "users")
public class UserAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String username;

    @Column(nullable = false)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected UserAccount() {
    }

    static UserAccount create(
            String username,
            String email,
            String passwordHash,
            String fullName,
            Role role,
            boolean active,
            Instant now
    ) {
        UserAccount account = new UserAccount();
        account.username = username;
        account.email = email;
        account.passwordHash = passwordHash;
        account.fullName = fullName;
        account.role = role;
        account.active = active;
        account.createdAt = now;
        account.updatedAt = now;
        return account;
    }

    void updateDetails(
            String email,
            String fullName,
            boolean active,
            String newPasswordHash,
            Instant now
    ) {
        this.email = email;
        this.fullName = fullName;
        this.active = active;
        if (newPasswordHash != null) {
            this.passwordHash = newPasswordHash;
        }
        this.updatedAt = now;
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getFullName() {
        return fullName;
    }

    public Role getRole() {
        return role;
    }

    public boolean isActive() {
        return active;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
