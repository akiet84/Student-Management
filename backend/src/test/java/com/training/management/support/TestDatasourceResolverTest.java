package com.training.management.support;

import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class TestDatasourceResolverTest {

    @Test
    void returnsExternalTargetWithDefaultCredentialsWhenTestDbUrlIsProvided() {
        TestDatasourceResolver.Target target = TestDatasourceResolver.resolve(
                Map.of("TEST_DB_URL", "  jdbc:postgresql://localhost:5433/training_management_test  ")
        );

        assertThat(target).isEqualTo(new TestDatasourceResolver.Target.External(
                "jdbc:postgresql://localhost:5433/training_management_test",
                "postgres",
                "postgres"
        ));
    }

    @Test
    void usesExplicitCredentialsWhenProvidedAndFallsBackToContainerWhenUrlMissingOrBlank() {
        TestDatasourceResolver.Target custom = TestDatasourceResolver.resolve(Map.of(
                "TEST_DB_URL", "jdbc:postgresql://postgres:5432/training_management_test",
                "TEST_DB_USERNAME", "ci_user",
                "TEST_DB_PASSWORD", "ci_pass"
        ));
        assertThat(custom).isEqualTo(new TestDatasourceResolver.Target.External(
                "jdbc:postgresql://postgres:5432/training_management_test",
                "ci_user",
                "ci_pass"
        ));

        assertThat(TestDatasourceResolver.resolve(Map.of()))
                .isEqualTo(new TestDatasourceResolver.Target.Container());
        assertThat(TestDatasourceResolver.resolve(Map.of(
                "TEST_DB_URL", "   ",
                "TEST_DB_USERNAME", "",
                "TEST_DB_PASSWORD", "   "
        ))).isEqualTo(new TestDatasourceResolver.Target.Container());
    }
}
