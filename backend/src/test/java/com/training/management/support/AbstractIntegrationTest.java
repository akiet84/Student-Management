package com.training.management.support;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Import(AbstractIntegrationTest.ClockTestConfig.class)
public abstract class AbstractIntegrationTest {

    private static final PostgreSQLContainer<?> POSTGRES_CONTAINER;

    static {
        String externalDbUrl = System.getenv("TEST_DB_URL");
        if (externalDbUrl == null || externalDbUrl.isBlank()) {
            POSTGRES_CONTAINER = new PostgreSQLContainer<>("postgres:16-alpine")
                    .withDatabaseName("training_management_test")
                    .withUsername("postgres")
                    .withPassword("postgres");
            POSTGRES_CONTAINER.start();
        } else {
            POSTGRES_CONTAINER = null;
        }
    }

    @DynamicPropertySource
    static void registerDatasourceProperties(DynamicPropertyRegistry registry) {
        String externalDbUrl = System.getenv("TEST_DB_URL");
        if (externalDbUrl != null && !externalDbUrl.isBlank()) {
            registry.add("spring.datasource.url", () -> externalDbUrl);
            registry.add("spring.datasource.username",
                    () -> envOrDefault("TEST_DB_USERNAME", "postgres"));
            registry.add("spring.datasource.password",
                    () -> envOrDefault("TEST_DB_PASSWORD", "postgres"));
        } else if (POSTGRES_CONTAINER != null) {
            registry.add("spring.datasource.url", POSTGRES_CONTAINER::getJdbcUrl);
            registry.add("spring.datasource.username", POSTGRES_CONTAINER::getUsername);
            registry.add("spring.datasource.password", POSTGRES_CONTAINER::getPassword);
        }
    }

    private static String envOrDefault(String key, String fallback) {
        String value = System.getenv(key);
        return (value == null || value.isBlank()) ? fallback : value;
    }

    @TestConfiguration
    static class ClockTestConfig {
        @Bean
        @Primary
        MutableClock testClock() {
            return new MutableClock(Instant.now());
        }
    }

    @Autowired
    protected TestRestTemplate restTemplate;

    @Autowired
    protected JdbcTemplate jdbcTemplate;

    @Autowired
    protected MutableClock mutableClock;

    @BeforeEach
    void resetClock() {
        mutableClock.resetToNow();
    }

    protected HttpHeaders bearerHeaders(String token) {
        HttpHeaders headers = jsonHeaders();
        headers.setBearerAuth(token);
        return headers;
    }

    protected HttpHeaders jsonHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));
        return headers;
    }

    protected void assertUniformError(ResponseEntity<JsonNode> response, HttpStatus expectedStatus, String expectedCode) {
        assertThat(response.getStatusCode()).isEqualTo(expectedStatus);
        JsonNode body = response.getBody();
        assertThat(body).isNotNull();
        assertThat(body.hasNonNull("timestamp")).isTrue();
        assertThat(body.get("status").asInt()).isEqualTo(expectedStatus.value());
        assertThat(body.get("error").asText()).isEqualTo(expectedCode);
        assertThat(body.get("message").asText()).isNotBlank();
        assertThat(body.has("details")).isTrue();
    }

    protected String loginAs(String identifier, String password) {
        ResponseEntity<JsonNode> response = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>(Map.of("identifier", identifier, "password", password), jsonHeaders()),
                JsonNode.class
        );
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        return response.getBody().get("accessToken").asText();
    }
}
