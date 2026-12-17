package com.renzo.listenup.review;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class LeitnerTest {

  private static final Instant NOW = Instant.parse("2026-11-14T10:00:00Z");

  @ParameterizedTest
  @CsvSource({"1, 2", "2, 3", "3, 4", "4, 5", "5, 5"})
  void aCorrectAnswerMovesTheClipUpOneBox(int box, int expected) {
    assertThat(Leitner.nextBox(box, true)).isEqualTo(expected);
  }

  @ParameterizedTest
  @CsvSource({"1", "3", "5"})
  void aMistakeSendsTheClipBackToTheFirstBox(int box) {
    assertThat(Leitner.nextBox(box, false)).isEqualTo(1);
  }

  @ParameterizedTest
  @CsvSource({"1, 1", "2, 3", "3, 7", "4, 14"})
  void eachBoxWaitsLongerThanThePreviousOne(int box, int days) {
    assertThat(Leitner.nextReview(box, NOW)).isEqualTo(NOW.plus(Duration.ofDays(days)));
  }

  @Test
  void learnedClipsAreNotReviewedAgain() {
    assertThat(Leitner.nextReview(5, NOW)).isNull();
  }
}
