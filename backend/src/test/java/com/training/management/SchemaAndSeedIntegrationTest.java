package com.training.management;

import com.training.management.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SchemaAndSeedIntegrationTest extends AbstractIntegrationTest {

    @Test
    void flywayCreatesAllTenDomainTables() {
        List<String> tables = jdbcTemplate.queryForList("""
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'public'
                  AND table_type = 'BASE TABLE'
                  AND table_name <> 'flyway_schema_history'
                ORDER BY table_name
                """, String.class);

        assertThat(tables).containsExactlyInAnyOrder(
                "users",
                "courses",
                "instructors",
                "instructor_courses",
                "students",
                "class_offerings",
                "sessions",
                "enrollments",
                "attendances",
                "assessment_results"
        );
    }

    @Test
    void demoSeedProvisionsAllFourRolesWithLinkedProfiles() {
        List<Map<String, Object>> users = jdbcTemplate.queryForList("""
                SELECT username, email, role, active
                FROM users
                ORDER BY username
                """);

        assertThat(users).hasSizeGreaterThanOrEqualTo(4);
        assertThat(users).extracting(row -> row.get("role"))
                .contains("TRAINING_ADMIN", "INSTRUCTOR", "STUDENT", "TRAINING_MANAGER");

        Integer instructorProfiles = jdbcTemplate.queryForObject("""
                SELECT COUNT(*)
                FROM instructors i
                JOIN users u ON u.id = i.user_id
                WHERE u.username = 'instructor' AND u.role = 'INSTRUCTOR'
                """, Integer.class);
        assertThat(instructorProfiles).isEqualTo(1);

        Integer studentProfiles = jdbcTemplate.queryForObject("""
                SELECT COUNT(*)
                FROM students s
                JOIN users u ON u.id = s.user_id
                WHERE u.username = 'student' AND u.role = 'STUDENT' AND s.status = 'ACTIVE'
                """, Integer.class);
        assertThat(studentProfiles).isEqualTo(1);
    }

    @Test
    void schemaEnforcesCheckConstraintsAndPartialActiveEnrollmentUniqueness() {
        Long courseId = jdbcTemplate.queryForObject("""
                INSERT INTO courses (code, name, duration_hours, grading_type)
                VALUES ('TST-101', 'Test Course', 12, 'SCORE')
                RETURNING id
                """, Long.class);

        Long classOfferingId = jdbcTemplate.queryForObject("""
                INSERT INTO class_offerings (code, name, course_id, start_date, end_date, max_capacity, enrollment_deadline, status)
                VALUES ('CLS-TST-101', 'Test Class Offering', ?, DATE '2027-01-10', DATE '2027-01-20', 20, TIMESTAMPTZ '2027-01-10 00:00:00+00', 'OPEN')
                RETURNING id
                """, Long.class, courseId);

        try {
            // end_time <= start_time must fail
            assertThatThrownBy(() -> jdbcTemplate.update("""
                    INSERT INTO sessions (class_offering_id, session_date, start_time, end_time)
                    VALUES (?, DATE '2027-01-11', TIME '10:00:00', TIME '10:00:00')
                    """, classOfferingId))
                    .isInstanceOf(DataIntegrityViolationException.class);

            Long studentId = jdbcTemplate.queryForObject("""
                    SELECT s.id FROM students s
                    JOIN users u ON u.id = s.user_id
                    WHERE u.username = 'student'
                    """, Long.class);

            // First CANCELLED enrollment + second CANCELLED enrollment (history preserved) + one active ENROLLED must succeed
            jdbcTemplate.update("""
                    INSERT INTO enrollments (class_offering_id, student_id, status, cancelled_at)
                    VALUES (?, ?, 'CANCELLED', NOW())
                    """, classOfferingId, studentId);
            jdbcTemplate.update("""
                    INSERT INTO enrollments (class_offering_id, student_id, status, cancelled_at)
                    VALUES (?, ?, 'CANCELLED', NOW())
                    """, classOfferingId, studentId);
            jdbcTemplate.update("""
                    INSERT INTO enrollments (class_offering_id, student_id, status)
                    VALUES (?, ?, 'ENROLLED')
                    """, classOfferingId, studentId);

            // Duplicate active ENROLLED for same (class_offering_id, student_id) must fail via uq_active_enrollment
            assertThatThrownBy(() -> jdbcTemplate.update("""
                    INSERT INTO enrollments (class_offering_id, student_id, status)
                    VALUES (?, ?, 'ENROLLED')
                    """, classOfferingId, studentId))
                    .isInstanceOf(DataIntegrityViolationException.class);
        } finally {
            jdbcTemplate.update("DELETE FROM enrollments WHERE class_offering_id = ?", classOfferingId);
            jdbcTemplate.update("DELETE FROM sessions WHERE class_offering_id = ?", classOfferingId);
            jdbcTemplate.update("DELETE FROM class_offerings WHERE id = ?", classOfferingId);
            jdbcTemplate.update("DELETE FROM courses WHERE id = ?", courseId);
        }
    }
}
