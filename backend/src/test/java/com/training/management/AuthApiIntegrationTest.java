package com.training.management;

import com.fasterxml.jackson.databind.JsonNode;
import com.training.management.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class AuthApiIntegrationTest extends AbstractIntegrationTest {

    @Test
    void loginWithUsernameAndEmailCaseInsensitiveReturnsJwtAndCurrentUserProfile() {
        // Login by username with whitespace and mixed case
        ResponseEntity<JsonNode> adminLogin = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>(Map.of("identifier", "  AdMiN  ", "password", "Demo@1234"), jsonHeaders()),
                JsonNode.class
        );

        assertThat(adminLogin.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode adminBody = adminLogin.getBody();
        assertThat(adminBody).isNotNull();
        assertThat(adminBody.get("tokenType").asText()).isEqualTo("Bearer");
        assertThat(adminBody.get("accessToken").asText()).isNotBlank();
        assertThat(adminBody.get("expiresIn").asLong()).isPositive();
        assertThat(adminBody.path("user").path("username").asText()).isEqualTo("admin");
        assertThat(adminBody.path("user").path("role").asText()).isEqualTo("TRAINING_ADMIN");

        // Verify /auth/me with Bearer token
        String adminToken = adminBody.get("accessToken").asText();
        ResponseEntity<JsonNode> meResponse = restTemplate.exchange(
                "/api/v1/auth/me",
                HttpMethod.GET,
                new HttpEntity<>(bearerHeaders(adminToken)),
                JsonNode.class
        );
        assertThat(meResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(meResponse.getBody().path("username").asText()).isEqualTo("admin");
        assertThat(meResponse.getBody().path("email").asText()).isEqualTo("admin@training.local");
        assertThat(meResponse.getBody().path("role").asText()).isEqualTo("TRAINING_ADMIN");

        // Login by email for instructor and student -> verify linked profile IDs
        ResponseEntity<JsonNode> instructorLogin = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>(Map.of("identifier", "Instructor@Training.Local", "password", "Demo@1234"), jsonHeaders()),
                JsonNode.class
        );
        assertThat(instructorLogin.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(instructorLogin.getBody().path("user").path("role").asText()).isEqualTo("INSTRUCTOR");
        assertThat(instructorLogin.getBody().path("user").path("instructorId").asLong()).isPositive();

        ResponseEntity<JsonNode> studentLogin = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>(Map.of("identifier", "student@training.local", "password", "Demo@1234"), jsonHeaders()),
                JsonNode.class
        );
        assertThat(studentLogin.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(studentLogin.getBody().path("user").path("role").asText()).isEqualTo("STUDENT");
        assertThat(studentLogin.getBody().path("user").path("studentId").asLong()).isPositive();

        ResponseEntity<JsonNode> managerLogin = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>(Map.of("identifier", "manager", "password", "Demo@1234"), jsonHeaders()),
                JsonNode.class
        );
        assertThat(managerLogin.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(managerLogin.getBody().path("user").path("role").asText()).isEqualTo("TRAINING_MANAGER");
    }

    @Test
    void invalidCredentialsAndUnknownUserReturn401WithUniformErrorPayload() {
        ResponseEntity<JsonNode> wrongPassword = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>(Map.of("identifier", "admin", "password", "WrongPass!"), jsonHeaders()),
                JsonNode.class
        );
        assertUniformError(wrongPassword, HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS");

        ResponseEntity<JsonNode> unknownUser = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>(Map.of("identifier", "nobody@training.local", "password", "Demo@1234"), jsonHeaders()),
                JsonNode.class
        );
        assertUniformError(unknownUser, HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS");
    }

    @Test
    void deactivatedAccountCannotLoginAndExistingTokenIsImmediatelyRejected() {
        ResponseEntity<JsonNode> initialLogin = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>(Map.of("identifier", "manager", "password", "Demo@1234"), jsonHeaders()),
                JsonNode.class
        );
        assertThat(initialLogin.getStatusCode()).isEqualTo(HttpStatus.OK);
        String token = initialLogin.getBody().get("accessToken").asText();

        try {
            jdbcTemplate.update("UPDATE users SET active = FALSE WHERE username = 'manager'");

            // Existing valid JWT must be rejected immediately on /auth/me
            ResponseEntity<JsonNode> meAfterDisable = restTemplate.exchange(
                    "/api/v1/auth/me",
                    HttpMethod.GET,
                    new HttpEntity<>(bearerHeaders(token)),
                    JsonNode.class
            );
            assertUniformError(meAfterDisable, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED");

            // Login with wrong password on disabled user must still say INVALID_CREDENTIALS
            ResponseEntity<JsonNode> disabledWrongPass = restTemplate.postForEntity(
                    "/api/v1/auth/login",
                    new HttpEntity<>(Map.of("identifier", "manager", "password", "Wrong!"), jsonHeaders()),
                    JsonNode.class
            );
            assertUniformError(disabledWrongPass, HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS");

            // Login with right password on disabled user returns ACCOUNT_DISABLED
            ResponseEntity<JsonNode> disabledRightPass = restTemplate.postForEntity(
                    "/api/v1/auth/login",
                    new HttpEntity<>(Map.of("identifier", "manager", "password", "Demo@1234"), jsonHeaders()),
                    JsonNode.class
            );
            assertUniformError(disabledRightPass, HttpStatus.UNAUTHORIZED, "ACCOUNT_DISABLED");
        } finally {
            jdbcTemplate.update("UPDATE users SET active = TRUE WHERE username = 'manager'");
        }
    }

    @Test
    void expiredMalformedAndMissingTokensAreRejectedWith401Json() {
        ResponseEntity<JsonNode> login = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>(Map.of("identifier", "student", "password", "Demo@1234"), jsonHeaders()),
                JsonNode.class
        );
        assertThat(login.getStatusCode()).isEqualTo(HttpStatus.OK);
        String token = login.getBody().get("accessToken").asText();

        // Missing token
        ResponseEntity<JsonNode> missing = restTemplate.exchange(
                "/api/v1/auth/me",
                HttpMethod.GET,
                new HttpEntity<>(jsonHeaders()),
                JsonNode.class
        );
        assertUniformError(missing, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED");

        // Garbage / forged token (sent as Authorization header, not request body)
        ResponseEntity<JsonNode> forged = restTemplate.exchange(
                "/api/v1/auth/me",
                HttpMethod.GET,
                new HttpEntity<>(bearerHeaders("not.a.valid.jwt")),
                JsonNode.class
        );
        assertUniformError(forged, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED");

        // Unsigned JWT (alg=none) sent as Authorization header
        ResponseEntity<JsonNode> algNone = restTemplate.exchange(
                "/api/v1/auth/me",
                HttpMethod.GET,
                new HttpEntity<>(bearerHeaders("eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.")),
                JsonNode.class
        );
        assertUniformError(algNone, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED");

        // Expired token via MutableClock (test config expiration = 3600s)
        mutableClock.advanceBy(Duration.ofSeconds(3601));
        ResponseEntity<JsonNode> expired = restTemplate.exchange(
                "/api/v1/auth/me",
                HttpMethod.GET,
                new HttpEntity<>(bearerHeaders(token)),
                JsonNode.class
        );
        assertUniformError(expired, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED");

        // Stale Authorization header must NOT block /auth/login
        HttpHeaders staleHeaders = bearerHeaders(token);
        ResponseEntity<JsonNode> loginWithStaleHeader = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>(Map.of("identifier", "student", "password", "Demo@1234"), staleHeaders),
                JsonNode.class
        );
        assertThat(loginWithStaleHeader.getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void validationErrorsAndNoSelfRegistrationEndpointAreEnforced() {
        ResponseEntity<JsonNode> blankFields = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>(Map.of("identifier", "   ", "password", ""), jsonHeaders()),
                JsonNode.class
        );
        assertUniformError(blankFields, HttpStatus.BAD_REQUEST, "VALIDATION_ERROR");
        assertThat(blankFields.getBody().get("details").isArray()).isTrue();
        assertThat(blankFields.getBody().get("details").size()).isGreaterThanOrEqualTo(2);

        HttpHeaders rawJson = new HttpHeaders(jsonHeaders());
        ResponseEntity<JsonNode> malformedJson = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>("{broken-json", rawJson),
                JsonNode.class
        );
        assertUniformError(malformedJson, HttpStatus.BAD_REQUEST, "BAD_REQUEST");

        ResponseEntity<JsonNode> wrongMethod = restTemplate.exchange(
                "/api/v1/auth/login",
                HttpMethod.GET,
                new HttpEntity<>(jsonHeaders()),
                JsonNode.class
        );
        assertThat(wrongMethod.getStatusCode()).isIn(HttpStatus.UNAUTHORIZED, HttpStatus.METHOD_NOT_ALLOWED);

        ResponseEntity<JsonNode> unauthenticatedRegister = restTemplate.postForEntity(
                "/api/v1/auth/register",
                new HttpEntity<>(Map.of("username", "hacker", "password", "Demo@1234"), jsonHeaders()),
                JsonNode.class
        );
        assertUniformError(unauthenticatedRegister, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED");

        String adminToken = loginAs("admin", "Demo@1234");
        ResponseEntity<JsonNode> authenticatedRegister = restTemplate.postForEntity(
                "/api/v1/auth/register",
                new HttpEntity<>(Map.of("username", "hacker", "password", "Demo@1234"), bearerHeaders(adminToken)),
                JsonNode.class
        );
        assertUniformError(authenticatedRegister, HttpStatus.NOT_FOUND, "NOT_FOUND");

        // Unsupported media type must return 415 uniform JSON error, not 500
        HttpHeaders plainTextHeaders = new HttpHeaders();
        plainTextHeaders.setContentType(MediaType.TEXT_PLAIN);
        plainTextHeaders.setAccept(List.of(MediaType.APPLICATION_JSON));
        ResponseEntity<JsonNode> unsupportedMediaType = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>("identifier=admin&password=Demo@1234", plainTextHeaders),
                JsonNode.class
        );
        assertUniformError(unsupportedMediaType, HttpStatus.UNSUPPORTED_MEDIA_TYPE, "UNSUPPORTED_MEDIA_TYPE");

        // Unacceptable media type must return 406 uniform JSON error, not 500
        HttpHeaders unacceptableHeaders = new HttpHeaders();
        unacceptableHeaders.setContentType(MediaType.APPLICATION_JSON);
        unacceptableHeaders.setAccept(List.of(MediaType.TEXT_PLAIN));
        ResponseEntity<JsonNode> notAcceptable = restTemplate.exchange(
                "/api/v1/auth/login",
                HttpMethod.POST,
                new HttpEntity<>(Map.of("identifier", "admin", "password", "Demo@1234"), unacceptableHeaders),
                JsonNode.class
        );
        assertUniformError(notAcceptable, HttpStatus.NOT_ACCEPTABLE, "NOT_ACCEPTABLE");
    }

    @Test
    void loginDoesNotReturn500WhenOneUsersUsernameMatchesAnotherUsersEmail() {
        jdbcTemplate.update(
                """
                INSERT INTO users (username, email, password_hash, full_name, role, active)
                VALUES ('admin@training.local', 'collision-test@training.local',
                        '$2b$10$f7y2aB/1Z4p.dM1L0b2J.eL6W0o/5uB4T7/t.rY/b3c/K3L4a6O8C',
                        'Collision Test User', 'STUDENT', TRUE)
                """
        );
        try {
            ResponseEntity<JsonNode> emailOwnerLogin = restTemplate.postForEntity(
                    "/api/v1/auth/login",
                    new HttpEntity<>(Map.of("identifier", "admin@training.local", "password", "Demo@1234"), jsonHeaders()),
                    JsonNode.class
            );
            assertThat(emailOwnerLogin.getStatusCode()).isEqualTo(HttpStatus.OK);
            assertThat(emailOwnerLogin.getBody().path("user").path("username").asText()).isEqualTo("admin");
        } finally {
            jdbcTemplate.update("DELETE FROM users WHERE email = 'collision-test@training.local'");
        }
    }
}
