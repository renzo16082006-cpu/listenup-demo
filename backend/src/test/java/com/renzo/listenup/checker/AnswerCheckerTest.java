package com.renzo.listenup.checker;

import static com.renzo.listenup.checker.TokenStatus.CORRECT;
import static com.renzo.listenup.checker.TokenStatus.EXTRA;
import static com.renzo.listenup.checker.TokenStatus.MISSING;
import static com.renzo.listenup.checker.TokenStatus.MISSPELLED;
import static com.renzo.listenup.checker.TokenStatus.WRONG;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

class AnswerCheckerTest {

  private static final String TEN_WORDS = "one two three four five six seven eight nine ten";

  private final AnswerChecker checker = new AnswerChecker();

  @Test
  void givesFullAccuracyForAnExactAnswer() {
    CheckResult result = checker.check("The cat sat on the mat.", "The cat sat on the mat.");

    assertThat(result.accuracy()).isEqualTo(1.0);
    assertThat(result.passed()).isTrue();
    assertThat(result.tokens()).extracting(CheckedToken::status).containsOnly(CORRECT);
  }

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      value = {
        "I'm happy. | I am happy",
        "I am happy. | i'm happy",
        "I’m happy. | I'm happy",
        "They don't know. | they do not know",
        "I'm gonna call you. | I am going to call you",
        "I wanna go. | I want to go",
        "He's here. | he is here",
        "He's gone. | he has gone",
        "I'd like that. | I would like that",
        "I'd seen it. | I had seen it",
        "I have 2 dogs. | I have two dogs",
        "I have two dogs. | I have 2 dogs",
        "Hello, world! | hello world",
        "HELLO WORLD | Hello   World",
      })
  void acceptsEquivalentWaysOfWritingTheSameSentence(String transcript, String answer) {
    CheckResult result = checker.check(transcript, answer);

    assertThat(result.accuracy()).isEqualTo(1.0);
    assertThat(result.passed()).isTrue();
  }

  @Test
  void countsAMisspelledWordAsHalf() {
    CheckResult result = checker.check("the house is big", "the hause is big");

    assertThat(result.accuracy()).isEqualTo(0.875);
    assertThat(result.passed()).isFalse();
    assertThat(result.tokens())
        .extracting(CheckedToken::status)
        .containsExactly(CORRECT, MISSPELLED, CORRECT, CORRECT);
  }

  @Test
  void passesWithExactlyNinetyPercent() {
    CheckResult result = checker.check(TEN_WORDS, "one two three four five six seven eight nine");

    assertThat(result.accuracy()).isEqualTo(0.9);
    assertThat(result.passed()).isTrue();
  }

  @Test
  void failsBelowNinetyPercent() {
    CheckResult result = checker.check(TEN_WORDS, "one two three four five six seven eight");

    assertThat(result.accuracy()).isEqualTo(0.8);
    assertThat(result.passed()).isFalse();
  }

  @Test
  void reportsExtraWordsWithoutLoweringTheAccuracy() {
    CheckResult result = checker.check("I like apples", "I really like apples");

    assertThat(result.accuracy()).isEqualTo(1.0);
    assertThat(result.tokens())
        .extracting(CheckedToken::status)
        .containsExactly(CORRECT, EXTRA, CORRECT, CORRECT);
  }

  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(strings = {"   ", "?!"})
  void marksEveryWordMissingWhenTheAnswerHasNoWords(String answer) {
    CheckResult result = checker.check("Hello world", answer);

    assertThat(result.accuracy()).isZero();
    assertThat(result.passed()).isFalse();
    assertThat(result.tokens()).extracting(CheckedToken::status).containsExactly(MISSING, MISSING);
  }

  @Test
  void givesZeroAccuracyWhenEveryWordIsDifferent() {
    CheckResult result = checker.check("good morning everyone", "xxxx yyyy zzzz");

    assertThat(result.accuracy()).isZero();
    assertThat(result.passed()).isFalse();
  }

  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(strings = {"   ", "..."})
  void rejectsATranscriptWithoutWords(String transcript) {
    assertThatThrownBy(() -> checker.check(transcript, "hello"))
        .isInstanceOf(IllegalArgumentException.class);
  }

  @Test
  void checksEachBoxAgainstItsOwnWord() {
    // Caso real: escribe mal el principio y deja vacíos los huecos del medio; la pista
    // "yesterday" está en su casilla y tiene que salir bien, no como palabra equivocada.
    List<String> words = List.of("You're", "saying", "the", "new", "sofa", "came", "yesterday,");
    List<String> boxes = List.of("you'll", "have", "to", "", "", "", "yesterday");

    CheckResult result = checker.checkWords(words, boxes);

    assertThat(result.tokens())
        .extracting(CheckedToken::expected, CheckedToken::status)
        .containsExactly(
            tuple("you", CORRECT),
            tuple("are", WRONG),
            tuple("saying", WRONG),
            tuple("the", WRONG),
            tuple("new", MISSING),
            tuple("sofa", MISSING),
            tuple("came", MISSING),
            tuple("yesterday", CORRECT));
    // 2 de 8 palabras (you're cuenta como "you are").
    assertThat(result.accuracy()).isEqualTo(2 / 8.0);
    assertThat(result.boxes())
        .containsExactly(WRONG, WRONG, WRONG, MISSING, MISSING, MISSING, CORRECT);
  }

  @Test
  void aBoxAcceptsContractionsTyposAndExtraWords() {
    CheckResult result =
        checker.checkWords(
            List.of("I'm", "gonna", "call", "you."), List.of("I am", "going to", "cal", "you now"));

    assertThat(result.tokens())
        .extracting(CheckedToken::status)
        .containsExactly(CORRECT, CORRECT, CORRECT, CORRECT, MISSPELLED, CORRECT, EXTRA);
    assertThat(result.accuracy()).isEqualTo(5.5 / 6);
    // "you now" en el hueco de "you.": sobra una palabra, así que la casilla está mal.
    assertThat(result.boxes()).containsExactly(CORRECT, CORRECT, MISSPELLED, WRONG);
  }

  @Test
  void skipsBoxesThatAreOnlyPunctuationAndNeedsOneAnswerPerBox() {
    CheckResult result =
        checker.checkWords(List.of("Wait", "-", "what?"), List.of("wait", "", "what"));
    assertThat(result.passed()).isTrue();
    assertThat(result.boxes()).containsExactly(CORRECT, CORRECT, CORRECT);
    assertThatThrownBy(() -> checker.checkWords(List.of("Wait", "what?"), List.of("wait")))
        .isInstanceOf(IllegalArgumentException.class);
  }
}
