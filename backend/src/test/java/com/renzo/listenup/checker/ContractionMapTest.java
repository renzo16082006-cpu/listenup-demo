package com.renzo.listenup.checker;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class ContractionMapTest {

  @ParameterizedTest
  @CsvSource({
    "i'm, i am",
    "don't, do not",
    "won't, will not",
    "can't, can not",
    "you're, you are",
    "we've, we have",
    "they'll, they will",
    "let's, let us",
    "gonna, going to",
    "wanna, want to",
    "gotta, got to",
  })
  void expandsContractionsWithOneMeaning(String contraction, String expansion) {
    assertThat(ContractionMap.expansions(contraction)).containsExactly(expansion);
  }

  @Test
  void givesBothMeaningsOfApostropheS() {
    assertThat(ContractionMap.expansions("it's")).containsExactly("it is", "it has");
  }

  @Test
  void givesBothMeaningsOfApostropheD() {
    assertThat(ContractionMap.expansions("i'd")).containsExactly("i would", "i had");
  }

  @Test
  void returnsTheSameWordWhenItIsNotAContraction() {
    assertThat(ContractionMap.expansions("house")).containsExactly("house");
    assertThat(ContractionMap.expansions("john's")).containsExactly("john's");
  }
}
