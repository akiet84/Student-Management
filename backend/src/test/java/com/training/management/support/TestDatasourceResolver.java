package com.training.management.support;

import java.util.Map;

public final class TestDatasourceResolver {

    public sealed interface Target permits Target.External, Target.Container {
        record External(String url, String username, String password) implements Target {
        }

        record Container() implements Target {
        }
    }

    private TestDatasourceResolver() {
    }

    public static Target resolve(Map<String, String> env) {
        String url = env.get("TEST_DB_URL");
        if (url == null || url.isBlank()) {
            return new Target.Container();
        }
        return new Target.External(
                url.trim(),
                envOrDefault(env, "TEST_DB_USERNAME", "postgres"),
                envOrDefault(env, "TEST_DB_PASSWORD", "postgres")
        );
    }

    private static String envOrDefault(Map<String, String> env, String key, String fallback) {
        String value = env.get(key);
        return (value == null || value.isBlank()) ? fallback : value.trim();
    }
}
