package com.training.management;

import com.fasterxml.jackson.databind.JsonNode;
import com.training.management.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import static org.assertj.core.api.Assertions.assertThat;

class RoleGuardIntegrationTest extends AbstractIntegrationTest {

    @Test
    void enforcesRoleMatrixAndManagerReadOnlyAcrossAllFourRoles() {
        String adminToken = loginAs("admin", "Demo@1234");
        String instructorToken = loginAs("instructor", "Demo@1234");
        String studentToken = loginAs("student", "Demo@1234");
        String managerToken = loginAs("manager", "Demo@1234");

        // Unauthenticated -> 401
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/admin-only", null, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED");
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/audit-read", null, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED");

        // Admin-only endpoint
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/admin-only", adminToken, HttpStatus.OK, null);
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/admin-only", instructorToken, HttpStatus.FORBIDDEN, "FORBIDDEN");
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/admin-only", studentToken, HttpStatus.FORBIDDEN, "FORBIDDEN");
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/admin-only", managerToken, HttpStatus.FORBIDDEN, "FORBIDDEN");

        // Instructor-only endpoint
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/instructor-only", instructorToken, HttpStatus.OK, null);
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/instructor-only", adminToken, HttpStatus.FORBIDDEN, "FORBIDDEN");
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/instructor-only", studentToken, HttpStatus.FORBIDDEN, "FORBIDDEN");
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/instructor-only", managerToken, HttpStatus.FORBIDDEN, "FORBIDDEN");

        // Student-only endpoint
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/student-only", studentToken, HttpStatus.OK, null);
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/student-only", adminToken, HttpStatus.FORBIDDEN, "FORBIDDEN");
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/student-only", instructorToken, HttpStatus.FORBIDDEN, "FORBIDDEN");
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/student-only", managerToken, HttpStatus.FORBIDDEN, "FORBIDDEN");

        // Training Manager read-only enforcement
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/audit-read", managerToken, HttpStatus.OK, null);
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/audit-read", adminToken, HttpStatus.OK, null);
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/audit-read", instructorToken, HttpStatus.FORBIDDEN, "FORBIDDEN");
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/audit-read", studentToken, HttpStatus.FORBIDDEN, "FORBIDDEN");

        assertStatus(HttpMethod.POST, "/api/v1/test-rbac/audit-mutate", managerToken, HttpStatus.FORBIDDEN, "FORBIDDEN");
        assertStatus(HttpMethod.POST, "/api/v1/test-rbac/audit-mutate", adminToken, HttpStatus.OK, null);
    }

    @Test
    void liveRoleUpdateInDatabaseTakesEffectImmediatelyOnSubsequentRequests() {
        String managerToken = loginAs("manager", "Demo@1234");
        assertStatus(HttpMethod.GET, "/api/v1/test-rbac/admin-only", managerToken, HttpStatus.FORBIDDEN, "FORBIDDEN");

        try {
            jdbcTemplate.update("UPDATE users SET role = 'TRAINING_ADMIN' WHERE username = 'manager'");
            assertStatus(HttpMethod.GET, "/api/v1/test-rbac/admin-only", managerToken, HttpStatus.OK, null);
        } finally {
            jdbcTemplate.update("UPDATE users SET role = 'TRAINING_MANAGER' WHERE username = 'manager'");
        }
    }

    private void assertStatus(
            HttpMethod method,
            String path,
            String token,
            HttpStatus expectedStatus,
            String expectedErrorCode
    ) {
        HttpEntity<Void> entity = token == null
                ? new HttpEntity<>(jsonHeaders())
                : new HttpEntity<>(bearerHeaders(token));
        ResponseEntity<JsonNode> response = restTemplate.exchange(path, method, entity, JsonNode.class);
        if (expectedErrorCode != null) {
            assertUniformError(response, expectedStatus, expectedErrorCode);
        } else {
            assertThat(response.getStatusCode()).isEqualTo(expectedStatus);
        }
    }
}
