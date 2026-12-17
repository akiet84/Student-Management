package com.training.management.support;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/test-rbac")
public class TestRbacProbeController {

    @GetMapping("/admin-only")
    @PreAuthorize("hasRole('TRAINING_ADMIN')")
    public Map<String, String> adminOnly() {
        return Map.of("scope", "admin");
    }

    @GetMapping("/instructor-only")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public Map<String, String> instructorOnly() {
        return Map.of("scope", "instructor");
    }

    @GetMapping("/student-only")
    @PreAuthorize("hasRole('STUDENT')")
    public Map<String, String> studentOnly() {
        return Map.of("scope", "student");
    }

    @GetMapping("/audit-read")
    @PreAuthorize("hasAnyRole('TRAINING_ADMIN', 'TRAINING_MANAGER')")
    public Map<String, String> auditRead() {
        return Map.of("scope", "audit-read");
    }

    @PostMapping("/audit-mutate")
    @PreAuthorize("hasRole('TRAINING_ADMIN')")
    public Map<String, String> auditMutate() {
        return Map.of("scope", "audit-mutate");
    }
}
