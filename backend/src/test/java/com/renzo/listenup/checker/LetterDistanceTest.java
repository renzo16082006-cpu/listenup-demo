package com.renzo.listenup.checker;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class LetterDistanceTest {

  @ParameterizedTest
  @CsvSource({
    "house, house, 0",
    "house, hause, 1",
    "tree, three, 1",
    "their, there, 2",
    "kitten, sitting, 3",
    "'', abc, 3",
    "abc, '', 3",
  })
  void countsTheLetterEditsBetweenTwoWords(String first, String second, int distance) {
    assertThat(LetterDistance.between(first, second)).isEqualTo(distance);
  }
}
