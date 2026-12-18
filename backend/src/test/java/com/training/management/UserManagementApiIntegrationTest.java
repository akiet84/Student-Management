package com.training.management;

import com.fasterxml.jackson.databind.JsonNode;
import com.training.management.support.AbstractIntegrationTest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

class UserManagementApiIntegrationTest extends AbstractIntegrationTest {

    @AfterEach
    void cleanupTestUsers() {
        jdbcTemplate.update("UPDATE users SET active = TRUE WHERE username IN ('admin', 'instructor', 'student', 'manager')");
        jdbcTemplate.update("DELETE FROM instructors WHERE user_id IN (SELECT id FROM users WHERE username LIKE 'tdd_%')");
        jdbcTemplate.update("DELETE FROM students WHERE user_id IN (SELECT id FROM users WHERE username LIKE 'tdd_%')");
        jdbcTemplate.update("DELETE FROM users WHERE username LIKE 'tdd_%'");
    }

    @Test
    void adminCanCreateAccountsForAllFourRolesWithAutoProvisionedProfilesAndLoginWorks() {
        String adminToken = loginAs("admin", "Demo@1234");

        ResponseEntity<JsonNode> instructorRes = createUser(
                adminToken,
                "  tdd_inst_01 ",
                "  TDD.Inst01@Training.Local  ",
                "  Nguyễn Giảng Viên Mới  ",
                "Pass@1234",
                "INSTRUCTOR",
                true
        );
        assertThat(instructorRes.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        JsonNode instructorBody = instructorRes.getBody();
        assertThat(instructorBody).isNotNull();
        assertThat(instructorBody.get("id").asLong()).isPositive();
        assertThat(instructorBody.get("username").asText()).isEqualTo("tdd_inst_01");
        assertThat(instructorBody.get("email").asText()).isEqualTo("tdd.inst01@training.local");
        assertThat(instructorBody.get("fullName").asText()).isEqualTo("Nguyễn Giảng Viên Mới");
        assertThat(instructorBody.get("role").asText()).isEqualTo("INSTRUCTOR");
        assertThat(instructorBody.get("active").asBoolean()).isTrue();
        assertThat(instructorBody.get("instructorId").asLong()).isPositive();
        assertThat(instructorBody.get("studentId").isNull()).isTrue();
        assertThat(instructorBody.has("password")).isFalse();
        assertThat(instructorBody.has("passwordHash")).isFalse();

        String newInstructorToken = loginAs("tdd_inst_01", "Pass@1234");
        ResponseEntity<JsonNode> instructorMe = restTemplate.exchange(
                "/api/v1/auth/me",
                HttpMethod.GET,
                new HttpEntity<>(bearerHeaders(newInstructorToken)),
                JsonNode.class
        );
        assertThat(instructorMe.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(instructorMe.getBody().get("instructorId").asLong())
                .isEqualTo(instructorBody.get("instructorId").asLong());

        ResponseEntity<JsonNode> studentRes = createUser(
                adminToken,
                "tdd_stud_01",
                "tdd.stud01@training.local",
                "Trần Học Viên Mới",
                "Pass@1234",
                "STUDENT",
                true
        );
        assertThat(studentRes.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        JsonNode studentBody = studentRes.getBody();
        assertThat(studentBody.get("studentId").asLong()).isPositive();
        assertThat(studentBody.get("instructorId").isNull()).isTrue();

        String newStudentToken = loginAs("tdd.stud01@training.local", "Pass@1234");
        ResponseEntity<JsonNode> studentMe = restTemplate.exchange(
                "/api/v1/auth/me",
                HttpMethod.GET,
                new HttpEntity<>(bearerHeaders(newStudentToken)),
                JsonNode.class
        );
        assertThat(studentMe.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(studentMe.getBody().get("studentId").asLong())
                .isEqualTo(studentBody.get("studentId").asLong());

        ResponseEntity<JsonNode> newAdminRes = createUser(
                adminToken,
                "tdd_admin_02",
                "tdd.admin02@training.local",
                "Lê Quản Trị Hai",
                "Pass@1234",
                "TRAINING_ADMIN",
                null
        );
        assertThat(newAdminRes.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(newAdminRes.getBody().get("active").asBoolean()).isTrue();
        assertThat(newAdminRes.getBody().get("instructorId").isNull()).isTrue();
        assertThat(newAdminRes.getBody().get("studentId").isNull()).isTrue();

        ResponseEntity<JsonNode> managerRes = createUser(
                adminToken,
                "tdd_mgr_01",
                "tdd.mgr01@training.local",
                "Phạm Quản Lý Mới",
                "Pass@1234",
                "TRAINING_MANAGER",
                true
        );
        assertThat(managerRes.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(managerRes.getBody().get("instructorId").isNull()).isTrue();
        assertThat(managerRes.getBody().get("studentId").isNull()).isTrue();
    }

    @Test
    void inactiveCreatedAccountsHaveMatchingProfileStateAndCannotLogin() {
        String adminToken = loginAs("admin", "Demo@1234");

        ResponseEntity<JsonNode> inactiveInstructor = createUser(
                adminToken,
                "tdd_inst_inactive",
                "tdd.inst.inactive@training.local",
                "Giảng Viên Tạm Khóa",
                "Pass@1234",
                "INSTRUCTOR",
                false
        );
        assertThat(inactiveInstructor.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(inactiveInstructor.getBody().get("active").asBoolean()).isFalse();
        assertThat(inactiveInstructor.getBody().get("instructorId").asLong()).isPositive();

        Boolean instructorProfileActive = jdbcTemplate.queryForObject(
                "SELECT active FROM instructors WHERE id = ?",
                Boolean.class,
                inactiveInstructor.getBody().get("instructorId").asLong()
        );
        assertThat(instructorProfileActive).isFalse();

        ResponseEntity<JsonNode> inactiveStudent = createUser(
                adminToken,
                "tdd_stud_inactive",
                "tdd.stud.inactive@training.local",
                "Học Viên Tạm Khóa",
                "Pass@1234",
                "STUDENT",
                false
        );
        assertThat(inactiveStudent.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(inactiveStudent.getBody().get("active").asBoolean()).isFalse();
        assertThat(inactiveStudent.getBody().get("studentId").asLong()).isPositive();

        String studentStatus = jdbcTemplate.queryForObject(
                "SELECT status FROM students WHERE id = ?",
                String.class,
                inactiveStudent.getBody().get("studentId").asLong()
        );
        assertThat(studentStatus).isEqualTo("INACTIVE");

        ResponseEntity<JsonNode> loginAttempt = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>(Map.of("identifier", "tdd_stud_inactive", "password", "Pass@1234"), jsonHeaders()),
                JsonNode.class
        );
        assertUniformError(loginAttempt, HttpStatus.UNAUTHORIZED, "ACCOUNT_DISABLED");
    }

    @Test
    void adminCanListAndFilterUsersByRoleActiveAndSearchWithWildcardEscapingAndOrdering() {
        String adminToken = loginAs("admin", "Demo@1234");

        mutableClock.advanceBy(Duration.ofSeconds(10));
        Long olderId = createUser(
                adminToken,
                "tdd_list_viet",
                "tdd.viet@training.local",
                "Nguyễn Việt Nam",
                "Pass@1234",
                "INSTRUCTOR",
                true
        ).getBody().get("id").asLong();

        mutableClock.advanceBy(Duration.ofSeconds(10));
        Long middleId = createUser(
                adminToken,
                "tdd_list_wildcard",
                "tdd.wild@training.local",
                "Học viên 50% _đặc_biệt\\test",
                "Pass@1234",
                "STUDENT",
                false
        ).getBody().get("id").asLong();

        mutableClock.advanceBy(Duration.ofSeconds(10));
        Long newestId = createUser(
                adminToken,
                "tdd_list_active_stud",
                "tdd.stud.active@training.local",
                "Trần Thị Bình",
                "Pass@1234",
                "STUDENT",
                true
        ).getBody().get("id").asLong();

        ResponseEntity<JsonNode> allRes = restTemplate.exchange(
                "/api/v1/users",
                HttpMethod.GET,
                new HttpEntity<>(bearerHeaders(adminToken)),
                JsonNode.class
        );
        assertThat(allRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode allBody = allRes.getBody();
        assertThat(allBody).isNotNull();
        assertThat(allBody.isArray()).isTrue();
        List<Long> returnedIds = new ArrayList<>();
        for (JsonNode row : allBody) {
            returnedIds.add(row.get("id").asLong());
            assertThat(row.has("password")).isFalse();
            assertThat(row.has("passwordHash")).isFalse();
        }
        assertThat(returnedIds.indexOf(newestId)).isLessThan(returnedIds.indexOf(middleId));
        assertThat(returnedIds.indexOf(middleId)).isLessThan(returnedIds.indexOf(olderId));

        URI activeStudentsUri = UriComponentsBuilder.fromPath("/api/v1/users")
                .queryParam("role", "STUDENT")
                .queryParam("active", false)
                .build()
                .encode()
                .toUri();
        ResponseEntity<JsonNode> inactiveStudentsRes = restTemplate.exchange(
                activeStudentsUri,
                HttpMethod.GET,
                new HttpEntity<>(bearerHeaders(adminToken)),
                JsonNode.class
        );
        assertThat(inactiveStudentsRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(extractUsernames(inactiveStudentsRes.getBody()))
                .containsExactly("tdd_list_wildcard");

        URI vietSearchUri = UriComponentsBuilder.fromPath("/api/v1/users")
                .queryParam("search", "VIỆT")
                .build()
                .encode()
                .toUri();
        ResponseEntity<JsonNode> vietSearchRes = restTemplate.exchange(
                vietSearchUri,
                HttpMethod.GET,
                new HttpEntity<>(bearerHeaders(adminToken)),
                JsonNode.class
        );
        assertThat(vietSearchRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(extractUsernames(vietSearchRes.getBody()))
                .containsExactly("tdd_list_viet");

        URI wildcardSearchUri = UriComponentsBuilder.fromPath("/api/v1/users")
                .queryParam("search", "50% _đặc")
                .build()
                .encode()
                .toUri();
        ResponseEntity<JsonNode> wildcardSearchRes = restTemplate.exchange(
                wildcardSearchUri,
                HttpMethod.GET,
                new HttpEntity<>(bearerHeaders(adminToken)),
                JsonNode.class
        );
        assertThat(wildcardSearchRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(extractUsernames(wildcardSearchRes.getBody()))
                .containsExactly("tdd_list_wildcard");

        URI backslashSearchUri = UriComponentsBuilder.fromPath("/api/v1/users")
                .queryParam("search", "\\test")
                .build()
                .encode()
                .toUri();
        ResponseEntity<JsonNode> backslashSearchRes = restTemplate.exchange(
                backslashSearchUri,
                HttpMethod.GET,
                new HttpEntity<>(bearerHeaders(adminToken)),
                JsonNode.class
        );
        assertThat(backslashSearchRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(extractUsernames(backslashSearchRes.getBody()))
                .containsExactly("tdd_list_wildcard");

        URI blankSearchUri = UriComponentsBuilder.fromPath("/api/v1/users")
                .queryParam("search", "   ")
                .build()
                .encode()
                .toUri();
        ResponseEntity<JsonNode> blankSearchRes = restTemplate.exchange(
                blankSearchUri,
                HttpMethod.GET,
                new HttpEntity<>(bearerHeaders(adminToken)),
                JsonNode.class
        );
        assertThat(blankSearchRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(blankSearchRes.getBody().size()).isEqualTo(allBody.size());

        ResponseEntity<JsonNode> invalidRoleRes = restTemplate.exchange(
                "/api/v1/users?role=INVALID",
                HttpMethod.GET,
                new HttpEntity<>(bearerHeaders(adminToken)),
                JsonNode.class
        );
        assertUniformError(invalidRoleRes, HttpStatus.BAD_REQUEST, "BAD_REQUEST");
    }

    @Test
    void nonAdminAndUnauthenticatedUsersCannotListAccounts() {
        ResponseEntity<JsonNode> unauth = restTemplate.exchange(
                "/api/v1/users",
                HttpMethod.GET,
                new HttpEntity<>(jsonHeaders()),
                JsonNode.class
        );
        assertUniformError(unauth, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED");

        for (String nonAdmin : List.of("instructor", "student", "manager")) {
            String token = loginAs(nonAdmin, "Demo@1234");
            ResponseEntity<JsonNode> forbidden = restTemplate.exchange(
                    "/api/v1/users",
                    HttpMethod.GET,
                    new HttpEntity<>(bearerHeaders(token)),
                    JsonNode.class
            );
            assertUniformError(forbidden, HttpStatus.FORBIDDEN, "FORBIDDEN");
        }
    }

    private List<String> extractUsernames(JsonNode arrayNode) {
        List<String> usernames = new ArrayList<>();
        for (JsonNode row : arrayNode) {
            usernames.add(row.get("username").asText());
        }
        return usernames;
    }

    @Test
    void nonAdminAndUnauthenticatedUsersCannotCreateAccounts() {
        ResponseEntity<JsonNode> unauth = restTemplate.postForEntity(
                "/api/v1/users",
                new HttpEntity<>(userPayload("tdd_unauth", "tdd.unauth@training.local", "No Auth", "Pass@1234", "STUDENT", true), jsonHeaders()),
                JsonNode.class
        );
        assertUniformError(unauth, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED");

        for (String nonAdmin : List.of("instructor", "student", "manager")) {
            String token = loginAs(nonAdmin, "Demo@1234");
            ResponseEntity<JsonNode> forbidden = createUser(
                    token,
                    "tdd_forbid_" + nonAdmin,
                    "tdd.forbid." + nonAdmin + "@training.local",
                    "Forbidden Target",
                    "Pass@1234",
                    "STUDENT",
                    true
            );
            assertUniformError(forbidden, HttpStatus.FORBIDDEN, "FORBIDDEN");
        }
    }

    @Test
    void adminCanUpdateUserAndOptionallyResetPasswordPreservingEmailCaseInsensitivity() {
        String adminToken = loginAs("admin", "Demo@1234");
        JsonNode created = createUser(
                adminToken,
                "tdd_upd_stud",
                "tdd.upd@training.local",
                "Nguyễn Ban Đầu",
                "OldPass@123",
                "STUDENT",
                true
        ).getBody();
        long userId = created.get("id").asLong();
        long studentId = created.get("studentId").asLong();
        Instant createdAt = Instant.parse(created.get("createdAt").asText());

        mutableClock.advanceBy(Duration.ofSeconds(60));

        ResponseEntity<JsonNode> updatedWithoutPass = updateUser(
                adminToken,
                userId,
                "  TDD.UPD@TRAINING.LOCAL  ",
                "  Nguyễn Đã Sửa  ",
                true,
                null
        );
        assertThat(updatedWithoutPass.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode updatedBody = updatedWithoutPass.getBody();
        assertThat(updatedBody.get("username").asText()).isEqualTo("tdd_upd_stud");
        assertThat(updatedBody.get("email").asText()).isEqualTo("tdd.upd@training.local");
        assertThat(updatedBody.get("fullName").asText()).isEqualTo("Nguyễn Đã Sửa");
        assertThat(updatedBody.get("studentId").asLong()).isEqualTo(studentId);
        assertThat(Instant.parse(updatedBody.get("updatedAt").asText())).isAfter(createdAt);
        assertThat(updatedBody.has("password")).isFalse();
        assertThat(updatedBody.has("passwordHash")).isFalse();

        assertThat(loginAs("tdd_upd_stud", "OldPass@123")).isNotBlank();

        String spacedPassword = "  New Pass@456 ";
        ResponseEntity<JsonNode> updatedWithPass = updateUser(
                adminToken,
                userId,
                "tdd.upd@training.local",
                "Nguyễn Đã Sửa",
                true,
                spacedPassword
        );
        assertThat(updatedWithPass.getStatusCode()).isEqualTo(HttpStatus.OK);

        ResponseEntity<JsonNode> oldPassLogin = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>(Map.of("identifier", "tdd_upd_stud", "password", "OldPass@123"), jsonHeaders()),
                JsonNode.class
        );
        assertUniformError(oldPassLogin, HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS");
        assertThat(loginAs("tdd_upd_stud", spacedPassword)).isNotBlank();
    }

    @Test
    void deactivatingUserBlocksJwtImmediatelyBlocksLoginAndSyncsLinkedProfiles() {
        String adminToken = loginAs("admin", "Demo@1234");
        JsonNode student = createUser(
                adminToken,
                "tdd_deact_stud",
                "tdd.deact.stud@training.local",
                "Học Viên Cần Khóa",
                "Pass@1234",
                "STUDENT",
                true
        ).getBody();
        long studentUserId = student.get("id").asLong();
        long studentProfileId = student.get("studentId").asLong();
        String studentToken = loginAs("tdd_deact_stud", "Pass@1234");

        JsonNode instructor = createUser(
                adminToken,
                "tdd_deact_inst",
                "tdd.deact.inst@training.local",
                "Giảng Viên Cần Khóa",
                "Pass@1234",
                "INSTRUCTOR",
                true
        ).getBody();
        long instructorUserId = instructor.get("id").asLong();
        long instructorProfileId = instructor.get("instructorId").asLong();

        ResponseEntity<JsonNode> disableStudentRes = updateUser(
                adminToken, studentUserId, "tdd.deact.stud@training.local", "Học Viên Cần Khóa", false, null
        );
        assertThat(disableStudentRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(disableStudentRes.getBody().get("active").asBoolean()).isFalse();

        ResponseEntity<JsonNode> disableInstRes = updateUser(
                adminToken, instructorUserId, "tdd.deact.inst@training.local", "Giảng Viên Cần Khóa", false, null
        );
        assertThat(disableInstRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(disableInstRes.getBody().get("active").asBoolean()).isFalse();

        ResponseEntity<JsonNode> meAfterDisable = restTemplate.exchange(
                "/api/v1/auth/me",
                HttpMethod.GET,
                new HttpEntity<>(bearerHeaders(studentToken)),
                JsonNode.class
        );
        assertUniformError(meAfterDisable, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED");

        ResponseEntity<JsonNode> loginAfterDisable = restTemplate.postForEntity(
                "/api/v1/auth/login",
                new HttpEntity<>(Map.of("identifier", "tdd_deact_stud", "password", "Pass@1234"), jsonHeaders()),
                JsonNode.class
        );
        assertUniformError(loginAfterDisable, HttpStatus.UNAUTHORIZED, "ACCOUNT_DISABLED");

        assertThat(jdbcTemplate.queryForObject("SELECT status FROM students WHERE id = ?", String.class, studentProfileId))
                .isEqualTo("INACTIVE");
        assertThat(jdbcTemplate.queryForObject("SELECT active FROM instructors WHERE id = ?", Boolean.class, instructorProfileId))
                .isFalse();

        assertThat(updateUser(
                adminToken, studentUserId, "tdd.deact.stud@training.local", "Học Viên Cần Khóa", true, null
        ).getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(updateUser(
                adminToken, instructorUserId, "tdd.deact.inst@training.local", "Giảng Viên Cần Khóa", true, null
        ).getStatusCode()).isEqualTo(HttpStatus.OK);

        assertThat(jdbcTemplate.queryForObject("SELECT status FROM students WHERE id = ?", String.class, studentProfileId))
                .isEqualTo("ACTIVE");
        assertThat(jdbcTemplate.queryForObject("SELECT active FROM instructors WHERE id = ?", Boolean.class, instructorProfileId))
                .isTrue();
        assertThat(loginAs("tdd_deact_stud", "Pass@1234")).isNotBlank();
    }

    @Test
    void selfDeactivationAndConcurrentLastAdminLockoutAreBlockedWith409() throws Exception {
        String primaryAdminToken = loginAs("admin", "Demo@1234");
        Long primaryAdminId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE username = 'admin'", Long.class);

        ResponseEntity<JsonNode> selfLockRes = updateUser(
                primaryAdminToken,
                primaryAdminId,
                "admin@training.local",
                "Nguyễn Quản Trị",
                false,
                null
        );
        assertUniformError(selfLockRes, HttpStatus.CONFLICT, "CONFLICT");
        assertThat(selfLockRes.getBody().get("details").toString()).contains("active");

        JsonNode secondAdmin = createUser(
                primaryAdminToken,
                "tdd_admin_race",
                "tdd.admin.race@training.local",
                "Quản Trị Thứ Hai",
                "Pass@1234",
                "TRAINING_ADMIN",
                true
        ).getBody();
        long secondAdminId = secondAdmin.get("id").asLong();
        String secondAdminToken = loginAs("tdd_admin_race", "Pass@1234");

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        try {
            Callable<ResponseEntity<JsonNode>> task1 = () -> {
                ready.countDown();
                start.await(5, TimeUnit.SECONDS);
                return updateUser(primaryAdminToken, secondAdminId, "tdd.admin.race@training.local", "Quản Trị Thứ Hai", false, null);
            };
            Callable<ResponseEntity<JsonNode>> task2 = () -> {
                ready.countDown();
                start.await(5, TimeUnit.SECONDS);
                return updateUser(secondAdminToken, primaryAdminId, "admin@training.local", "Nguyễn Quản Trị", false, null);
            };

            Future<ResponseEntity<JsonNode>> f1 = pool.submit(task1);
            Future<ResponseEntity<JsonNode>> f2 = pool.submit(task2);
            assertThat(ready.await(5, TimeUnit.SECONDS)).isTrue();
            start.countDown();

            ResponseEntity<JsonNode> r1 = f1.get(15, TimeUnit.SECONDS);
            ResponseEntity<JsonNode> r2 = f2.get(15, TimeUnit.SECONDS);

            List<HttpStatus> statuses = List.of(
                    HttpStatus.valueOf(r1.getStatusCode().value()),
                    HttpStatus.valueOf(r2.getStatusCode().value())
            );
            assertThat(statuses).containsExactlyInAnyOrder(HttpStatus.OK, HttpStatus.CONFLICT);

            Integer activeAdmins = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM users WHERE role = 'TRAINING_ADMIN' AND active = TRUE",
                    Integer.class
            );
            assertThat(activeAdmins).isGreaterThanOrEqualTo(1);
        } finally {
            pool.shutdownNow();
            jdbcTemplate.update("UPDATE users SET active = TRUE WHERE username = 'admin'");
        }
    }

    @Test
    void validationUniquenessConcurrentDuplicatesAndMissingUserReturnCleanClientErrors() throws Exception {
        String adminToken = loginAs("admin", "Demo@1234");

        assertUniformError(
                createUser(adminToken, "tdd@bad", "tdd.bad1@training.local", "Bad User", "Pass@1234", "STUDENT", true),
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR"
        );
        assertUniformError(
                createUser(adminToken, "tdd bad", "tdd.bad2@training.local", "Bad User", "Pass@1234", "STUDENT", true),
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR"
        );

        assertUniformError(
                createUser(adminToken, "tdd_pw1", "tdd.pw1@training.local", "Short Pw", "Short1!", "STUDENT", true),
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR"
        );
        assertUniformError(
                createUser(adminToken, "tdd_pw2", "tdd.pw2@training.local", "Space Pw", "        ", "STUDENT", true),
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR"
        );
        String over72Utf8Bytes = "á".repeat(37);
        ResponseEntity<JsonNode> over72Res = createUser(
                adminToken, "tdd_pw3", "tdd.pw3@training.local", "Long UTF8 Pw", over72Utf8Bytes, "STUDENT", true
        );
        assertUniformError(over72Res, HttpStatus.BAD_REQUEST, "VALIDATION_ERROR");
        assertThat(over72Res.getBody().get("details").toString()).contains("password");

        ResponseEntity<JsonNode> dupUsername = createUser(
                adminToken, "  ADMIN ", "tdd.unique1@training.local", "Dup Username", "Pass@1234", "STUDENT", true
        );
        assertUniformError(dupUsername, HttpStatus.CONFLICT, "CONFLICT");
        assertThat(dupUsername.getBody().get("details").toString()).contains("username");

        ResponseEntity<JsonNode> dupEmail = createUser(
                adminToken, "tdd_unique_user", "STUDENT@TRAINING.LOCAL", "Dup Email", "Pass@1234", "STUDENT", true
        );
        assertUniformError(dupEmail, HttpStatus.CONFLICT, "CONFLICT");
        assertThat(dupEmail.getBody().get("details").toString()).contains("email");

        long existingId = createUser(
                adminToken, "tdd_target", "tdd.target@training.local", "Target", "Pass@1234", "STUDENT", true
        ).getBody().get("id").asLong();

        ResponseEntity<JsonNode> blankPutPassword = updateUser(
                adminToken, existingId, "tdd.target@training.local", "Target", true, "        "
        );
        assertUniformError(blankPutPassword, HttpStatus.BAD_REQUEST, "VALIDATION_ERROR");

        ResponseEntity<JsonNode> conflictPutEmail = updateUser(
                adminToken, existingId, "ADMIN@TRAINING.LOCAL", "Target", true, null
        );
        assertUniformError(conflictPutEmail, HttpStatus.CONFLICT, "CONFLICT");
        assertThat(conflictPutEmail.getBody().get("details").toString()).contains("email");

        assertUniformError(
                updateUser(adminToken, 999999L, "none@training.local", "No One", true, null),
                HttpStatus.NOT_FOUND,
                "NOT_FOUND"
        );
        ResponseEntity<JsonNode> badId = restTemplate.exchange(
                "/api/v1/users/abc",
                HttpMethod.PUT,
                new HttpEntity<>(updatePayload("none@training.local", "No One", true, null), bearerHeaders(adminToken)),
                JsonNode.class
        );
        assertUniformError(badId, HttpStatus.BAD_REQUEST, "BAD_REQUEST");

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        try {
            Callable<ResponseEntity<JsonNode>> c1 = () -> {
                ready.countDown();
                start.await(5, TimeUnit.SECONDS);
                return createUser(adminToken, "tdd_race_dup", "tdd.race.dup1@training.local", "Race 1", "Pass@1234", "STUDENT", true);
            };
            Callable<ResponseEntity<JsonNode>> c2 = () -> {
                ready.countDown();
                start.await(5, TimeUnit.SECONDS);
                return createUser(adminToken, "TDD_RACE_DUP", "tdd.race.dup2@training.local", "Race 2", "Pass@1234", "STUDENT", true);
            };

            Future<ResponseEntity<JsonNode>> f1 = pool.submit(c1);
            Future<ResponseEntity<JsonNode>> f2 = pool.submit(c2);
            assertThat(ready.await(5, TimeUnit.SECONDS)).isTrue();
            start.countDown();

            List<HttpStatus> raceStatuses = List.of(
                    HttpStatus.valueOf(f1.get(15, TimeUnit.SECONDS).getStatusCode().value()),
                    HttpStatus.valueOf(f2.get(15, TimeUnit.SECONDS).getStatusCode().value())
            );
            assertThat(raceStatuses).containsExactlyInAnyOrder(HttpStatus.CREATED, HttpStatus.CONFLICT);
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void nonAdminAndUnauthenticatedUsersCannotUpdateAccounts() {
        ResponseEntity<JsonNode> unauth = updateUser(null, 1L, "x@training.local", "X", true, null);
        assertUniformError(unauth, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED");

        for (String nonAdmin : List.of("instructor", "student", "manager")) {
            String token = loginAs(nonAdmin, "Demo@1234");
            ResponseEntity<JsonNode> forbidden = updateUser(token, 1L, "x@training.local", "X", true, null);
            assertUniformError(forbidden, HttpStatus.FORBIDDEN, "FORBIDDEN");
        }
    }

    private ResponseEntity<JsonNode> updateUser(
            String token,
            Long userId,
            String email,
            String fullName,
            Boolean active,
            String password
    ) {
        return restTemplate.exchange(
                "/api/v1/users/" + userId,
                HttpMethod.PUT,
                new HttpEntity<>(
                        updatePayload(email, fullName, active, password),
                        token == null ? jsonHeaders() : bearerHeaders(token)
                ),
                JsonNode.class
        );
    }

    private Map<String, Object> updatePayload(
            String email,
            String fullName,
            Boolean active,
            String password
    ) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("email", email);
        body.put("fullName", fullName);
        body.put("active", active);
        if (password != null) {
            body.put("password", password);
        }
        return body;
    }

    private ResponseEntity<JsonNode> createUser(
            String token,
            String username,
            String email,
            String fullName,
            String password,
            String role,
            Boolean active
    ) {
        return restTemplate.postForEntity(
                "/api/v1/users",
                new HttpEntity<>(userPayload(username, email, fullName, password, role, active), bearerHeaders(token)),
                JsonNode.class
        );
    }

    private Map<String, Object> userPayload(
            String username,
            String email,
            String fullName,
            String password,
            String role,
            Boolean active
    ) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("username", username);
        body.put("email", email);
        body.put("fullName", fullName);
        body.put("password", password);
        body.put("role", role);
        if (active != null) {
            body.put("active", active);
        }
        return body;
    }
}
