package com.training.management.support;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicReference;

public class MutableClock extends Clock {

    private final AtomicReference<Instant> current;
    private final ZoneId zone;

    public MutableClock(Instant initialInstant) {
        this(new AtomicReference<>(initialInstant), ZoneOffset.UTC);
    }

    private MutableClock(AtomicReference<Instant> current, ZoneId zone) {
        this.current = current;
        this.zone = zone;
    }

    @Override
    public ZoneId getZone() {
        return zone;
    }

    @Override
    public Clock withZone(ZoneId zone) {
        return new MutableClock(this.current, zone);
    }

    @Override
    public Instant instant() {
        return current.get();
    }

    public void advanceBy(Duration duration) {
        current.updateAndGet(now -> now.plus(duration));
    }

    public void resetToNow() {
        current.set(Instant.now());
    }
}
