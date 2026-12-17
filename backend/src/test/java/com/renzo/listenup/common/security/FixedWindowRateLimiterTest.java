package com.renzo.listenup.common.security;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class FixedWindowRateLimiterTest {

  private final FixedWindowRateLimiter limiter = new FixedWindowRateLimiter(2, 1_000);

  @Test
  void allowsUpToTheLimitInsideAWindow() {
    assertThat(limiter.tryAcquire("1.1.1.1", 0)).isTrue();
    assertThat(limiter.tryAcquire("1.1.1.1", 500)).isTrue();
    assertThat(limiter.tryAcquire("1.1.1.1", 999)).isFalse();
  }

  @Test
  void startsAgainInTheNextWindow() {
    limiter.tryAcquire("1.1.1.1", 0);
    limiter.tryAcquire("1.1.1.1", 0);

    assertThat(limiter.tryAcquire("1.1.1.1", 1_000)).isTrue();
  }

  @Test
  void countsEachKeySeparately() {
    limiter.tryAcquire("1.1.1.1", 0);
    limiter.tryAcquire("1.1.1.1", 0);

    assertThat(limiter.tryAcquire("2.2.2.2", 0)).isTrue();
  }
}
