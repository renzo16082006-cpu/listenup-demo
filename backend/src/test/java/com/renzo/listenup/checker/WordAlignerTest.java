package com.renzo.listenup.checker;

import static com.renzo.listenup.checker.TokenStatus.CORRECT;
import static com.renzo.listenup.checker.TokenStatus.EXTRA;
import static com.renzo.listenup.checker.TokenStatus.MISSING;
import static com.renzo.listenup.checker.TokenStatus.MISSPELLED;
import static com.renzo.listenup.checker.TokenStatus.WRONG;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class WordAlignerTest {

  private final WordAligner aligner = new WordAligner();

  private static List<String> words(String sentence) {
    return sentence.isEmpty() ? List.of() : List.of(sentence.split(" "));
  }

  private List<CheckedToken> align(String expected, String actual) {
    return aligner.align(words(expected), words(actual));
  }

  @Test
  void marksEveryWordCorrectWhenBothSentencesAreEqual() {
    assertThat(align("the cat sat", "the cat sat"))
        .containsExactly(
            new CheckedToken("the", "the", CORRECT),
            new CheckedToken("cat", "cat", CORRECT),
            new CheckedToken("sat", "sat", CORRECT));
  }

  @Test
  void marksADifferentWordAsWrong() {
    assertThat(align("the cat sat", "the dog sat"))
        .containsExactly(
            new CheckedToken("the", "the", CORRECT),
            new CheckedToken("cat", "dog", WRONG),
            new CheckedToken("sat", "sat", CORRECT));
  }

  @Test
  void marksAWordTheUserSkippedAsMissing() {
    assertThat(align("i like green apples", "i like apples"))
        .containsExactly(
            new CheckedToken("i", "i", CORRECT),
            new CheckedToken("like", "like", CORRECT),
            new CheckedToken("green", null, MISSING),
            new CheckedToken("apples", "apples", CORRECT));
  }

  @Test
  void marksAWordTheUserAddedAsExtra() {
    assertThat(align("i like apples", "i really like apples"))
        .containsExactly(
            new CheckedToken("i", "i", CORRECT),
            new CheckedToken(null, "really", EXTRA),
            new CheckedToken("like", "like", CORRECT),
            new CheckedToken("apples", "apples", CORRECT));
  }

  @Test
  void marksAShortWordWithOneWrongLetterAsMisspelled() {
    assertThat(align("house", "hause"))
        .containsExactly(new CheckedToken("house", "hause", MISSPELLED));
  }

  @Test
  void marksAShortWordWithTwoWrongLettersAsWrong() {
    assertThat(align("their", "there")).containsExactly(new CheckedToken("their", "there", WRONG));
  }

  @Test
  void allowsTwoWrongLettersInLongWords() {
    assertThat(align("beautiful", "beutifull"))
        .containsExactly(new CheckedToken("beautiful", "beutifull", MISSPELLED));
  }

  @Test
  void marksALongWordWithThreeWrongLettersAsWrong() {
    assertThat(align("kitten", "sitting"))
        .containsExactly(new CheckedToken("kitten", "sitting", WRONG));
  }

  @Test
  void marksEverythingMissingWhenTheAnswerIsEmpty() {
    assertThat(align("hello world", ""))
        .containsExactly(
            new CheckedToken("hello", null, MISSING), new CheckedToken("world", null, MISSING));
  }

  @Test
  void marksEverythingExtraWhenNothingWasExpected() {
    assertThat(align("", "hello world"))
        .containsExactly(
            new CheckedToken(null, "hello", EXTRA), new CheckedToken(null, "world", EXTRA));
  }

  @Test
  void findsTheMatchingWordsAroundSeveralMistakes() {
    assertThat(align("she sells sea shells by the shore", "she sell shells bye the sea shore"))
        .extracting(CheckedToken::status)
        .containsExactly(
            CORRECT, MISSPELLED, MISSING, CORRECT, MISSPELLED, CORRECT, EXTRA, CORRECT);
  }
}
