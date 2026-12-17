package com.renzo.listenup.checker;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class NumberWordsTest {

  @ParameterizedTest
  @CsvSource({"0, zero", "1, one", "2, two", "10, ten", "13, thirteen", "20, twenty"})
  void writesNumbersUpToTwentyAsWords(String digits, String word) {
    assertThat(NumberWords.toWord(digits)).isEqualTo(word);
  }

  @ParameterizedTest
  @CsvSource({"21", "100", "1999", "two", "house", "2nd"})
  void leavesEverythingElseUntouched(String token) {
    assertThat(NumberWords.toWord(token)).isEqualTo(token);
  }
}
