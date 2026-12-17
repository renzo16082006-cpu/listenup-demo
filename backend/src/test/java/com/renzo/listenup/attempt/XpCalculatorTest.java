package com.renzo.listenup.attempt;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class XpCalculatorTest {

  @Test
  void aPerfectAnswerWithoutHelpGivesTheMaximum() {
    assertThat(XpCalculator.xpFor(1.0, true, 0, 3)).isEqualTo(20);
  }

  @Test
  void aFailedAttemptGivesNothing() {
    assertThat(XpCalculator.xpFor(0.8, false, 0, 0)).isZero();
  }

  @Test
  void hintsAndExtraReplaysCostPoints() {
    // 19 por la precisión, -2 por una pista y -2 por dos repeticiones de más.
    assertThat(XpCalculator.xpFor(0.95, true, 1, 5)).isEqualTo(15);
  }

  @Test
  void passingAlwaysGivesAtLeastTheMinimum() {
    assertThat(XpCalculator.xpFor(0.9, true, 10, 50)).isEqualTo(5);
  }
}
