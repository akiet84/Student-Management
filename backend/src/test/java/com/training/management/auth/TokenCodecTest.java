package com.training.management.auth;

import com.training.management.config.JwtProperties;
import com.training.management.support.MutableClock;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TokenCodecTest {

    private static final String VALID_SECRET = "unit-test-jwt-secret-key-at-least-32-bytes-long";

    @Test
    void jwtPropertiesRejectsShortSecretFailFast() {
        JwtProperties props = new JwtProperties();
        props.setSecret("too-short-secret");
        props.setExpirationSeconds(3600);

        assertThatThrownBy(props::validate)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("32");
    }

    @Test
    void tokenIsRejectedExactlyAtAndAfterExpirationBoundary() {
        Instant t0 = Instant.parse("2026-12-17T00:00:00Z");
        MutableClock clock = new MutableClock(t0);

        JwtProperties props = new JwtProperties();
        props.setSecret(VALID_SECRET);
        props.setExpirationSeconds(60);
        props.validate();

        TokenCodec codec = new TokenCodec(props, clock);
        UserAccount user = new UserAccount();
        ReflectionTestUtils.setField(user, "id", 42L);
        ReflectionTestUtils.setField(user, "role", Role.TRAINING_ADMIN);

        String token = codec.issueToken(user);
        assertThat(codec.parseUserId(token)).contains(42L);

        // One second before expiration: still valid
        clock.advanceBy(Duration.ofSeconds(59));
        assertThat(codec.parseUserId(token)).contains(42L);

        // Exactly at exp (now == exp): expired per RFC 7519
        clock.advanceBy(Duration.ofSeconds(1));
        assertThat(codec.parseUserId(token)).isEmpty();
    }

    @Test
    void tokenSignedWithDifferentSecretOrAlgNoneIsRejected() {
        MutableClock clock = new MutableClock(Instant.parse("2026-12-17T00:00:00Z"));
        JwtProperties propsA = new JwtProperties();
        propsA.setSecret(VALID_SECRET);
        propsA.setExpirationSeconds(300);

        JwtProperties propsB = new JwtProperties();
        propsB.setSecret("another-completely-different-secret-32-bytes-min");
        propsB.setExpirationSeconds(300);

        TokenCodec codecA = new TokenCodec(propsA, clock);
        TokenCodec codecB = new TokenCodec(propsB, clock);

        UserAccount user = new UserAccount();
        ReflectionTestUtils.setField(user, "id", 7L);
        ReflectionTestUtils.setField(user, "role", Role.STUDENT);

        String tokenFromA = codecA.issueToken(user);
        assertThat(codecB.parseUserId(tokenFromA)).isEmpty();

        // Unsigned JWT (alg=none): eyJhbGciOiJub25lIn0.eyJzdWIiOiI3In0.
        assertThat(codecA.parseUserId("eyJhbGciOiJub25lIn0.eyJzdWIiOiI3In0.")).isEmpty();
    }
}
