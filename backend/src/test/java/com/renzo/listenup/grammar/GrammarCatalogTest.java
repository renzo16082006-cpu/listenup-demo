package com.renzo.listenup.grammar;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.renzo.listenup.common.error.NotFoundException;
import com.renzo.listenup.grammar.GrammarTopic.Difficulty;
import com.renzo.listenup.grammar.GrammarTopic.Exercise;
import com.renzo.listenup.grammar.GrammarTopic.ExerciseType;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.core.io.ByteArrayResource;

class GrammarCatalogTest {

  private final ObjectMapper objectMapper = new ObjectMapper();

  @Test
  void theRealTopicsFileIsValid() throws IOException {
    GrammarCatalog catalog = new GrammarCatalog(objectMapper);

    assertThat(catalog.all())
        .extracting(GrammarTopic::slug)
        .startsWith("to-be", "do-does", "present-simple-continuous")
        .contains("passive", "obligation", "phrasal-verbs")
        .doesNotHaveDuplicates();
    assertThat(catalog.all())
        .allSatisfy(topic -> assertThat(topic.exercises()).hasSizeGreaterThan(5));
  }

  @Test
  void everyRuleAndExplanationIsAlsoInEnglish() throws IOException {
    // Para quien elige todo en inglés: ningún tema puede quedarse solo en español.
    GrammarCatalog catalog = new GrammarCatalog(objectMapper);

    assertThat(catalog.all())
        .allSatisfy(topic -> {
          assertThat(topic.introEn()).as(topic.slug()).hasSameSizeAs(topic.intro());
          assertThat(topic.exercises())
              .as(topic.slug())
              .allSatisfy(exercise -> assertThat(exercise.explanationEn()).isNotBlank());
        });
  }

  @Test
  void refusesATopicWithoutExercisesOfEveryLevel() {
    String json =
        """
        [{"slug":"t","group":"G","title":"T","summary":"S","intro":[],"exercises":[
          {"type":"TYPE","level":"EASY","sentence":"You ___ go.","answers":["must"],
           "explanation":"E"}]}]
        """;

    assertThatThrownBy(() -> catalogFrom(json))
        .isInstanceOf(IllegalStateException.class)
        .hasMessageContaining("without MEDIUM exercises");
  }

  @Test
  void anUnknownTopicIsNotFound() throws IOException {
    GrammarCatalog catalog = new GrammarCatalog(objectMapper);

    assertThatThrownBy(() -> catalog.get("nope")).isInstanceOf(NotFoundException.class);
  }

  @Test
  void refusesAChoiceWhoseAnswerIsNotAnOption() {
    String json =
        """
        [{"slug":"t","group":"G","title":"T","summary":"S","intro":[],"exercises":[
          {"type":"CHOICE","level":"EASY","sentence":"You ___ go.","options":["must","can"],
           "answers":["should"],"explanation":"E"}]}]
        """;

    assertThatThrownBy(() -> catalogFrom(json))
        .isInstanceOf(IllegalStateException.class)
        .hasMessageContaining("not one of the options");
  }

  @Test
  void refusesAnExerciseWithoutAGap() {
    String json =
        """
        [{"slug":"t","group":"G","title":"T","summary":"S","intro":[],"exercises":[
          {"type":"TYPE","level":"EASY","sentence":"You must go.","answers":["must"],"explanation":"E"}]}]
        """;

    assertThatThrownBy(() -> catalogFrom(json))
        .isInstanceOf(IllegalStateException.class)
        .hasMessageContaining("without a gap");
  }

  @Test
  void refusesAWordOrderExerciseWhoseAnswerUsesOtherWords() {
    String json =
        """
        [{"slug":"t","group":"G","title":"T","summary":"S","intro":[],"exercises":[
          {"type":"ORDER","level":"EASY","sentence":"Put the words in order.","options":["must","you","go"],
           "answers":["you must leave"],"explanation":"E"}]}]
        """;

    assertThatThrownBy(() -> catalogFrom(json))
        .isInstanceOf(IllegalStateException.class)
        .hasMessageContaining("does not use exactly the words");
  }

  @Test
  void refusesAFindTheMistakeExerciseWhoseWrongWordIsNotInTheSentence() {
    String json =
        """
        [{"slug":"t","group":"G","title":"T","summary":"S","intro":[],"exercises":[
          {"type":"ERROR","level":"EASY","sentence":"You must to go.","answers":["can"],"explanation":"E"}]}]
        """;

    assertThatThrownBy(() -> catalogFrom(json))
        .isInstanceOf(IllegalStateException.class)
        .hasMessageContaining("not a word of the sentence");
  }

  @Test
  void ordersAndMistakesIgnoreCaseAndThePunctuationAroundWords() {
    Exercise order =
        new Exercise(
            ExerciseType.ORDER,
            Difficulty.EASY,
            "Put the words in order.",
            List.of("You", "should", "have", "called"),
            List.of("You should have called."),
            "E");
    Exercise mistake =
        new Exercise(
            ExerciseType.ERROR, Difficulty.HARD, "You must to go.", null, List.of("to"), "E");

    assertThat(order.accepts("you should have called")).isTrue();
    assertThat(order.accepts("should you have called")).isFalse();
    assertThat(mistake.accepts("to,")).isTrue();
    assertThat(mistake.accepts("must")).isFalse();
  }

  @Test
  void checksEachGapAndEachEndingOnItsOwn() {
    Exercise twoGaps =
        new Exercise(
            ExerciseType.TYPE,
            Difficulty.HARD,
            "If I ___ (know), I ___ (go).",
            null,
            List.of("had known / would have gone"),
            "E");
    Exercise match =
        new Exercise(
            ExerciseType.MATCH,
            Difficulty.MEDIUM,
            "Match.",
            List.of("You mustn't", "You should"),
            List.of("smoke here. | see a doctor."),
            "E");

    assertThat(twoGaps.accepts("Had known,/ would have  gone.")).isTrue();
    assertThat(twoGaps.accepts("would have gone / had known")).isFalse();
    assertThat(twoGaps.accepts("had known would have gone")).isFalse();
    assertThat(match.accepts("smoke here | see a doctor")).isTrue();
    assertThat(match.accepts("see a doctor | smoke here")).isFalse();
  }

  @Test
  void refusesAnAnswerTooLongForTheApi() {
    String answer = "a".repeat(Exercise.MAX_ANSWER_LENGTH + 1);
    String json =
        """
        [{"slug":"t","group":"G","title":"T","summary":"S","intro":[],"exercises":[
          {"type":"REWRITE","level":"EASY","sentence":"Rewrite.","answers":["%s"],
           "explanation":"E"}]}]
        """
            .formatted(answer);

    assertThatThrownBy(() -> catalogFrom(json))
        .isInstanceOf(IllegalStateException.class)
        .hasMessageContaining("too long");
  }

  @Test
  void refusesAnAnswerThatDoesNotFillEveryGap() {
    String json =
        """
        [{"slug":"t","group":"G","title":"T","summary":"S","intro":[],"exercises":[
          {"type":"TYPE","level":"EASY","sentence":"If I ___, I ___.","answers":["knew"],
           "explanation":"E"}]}]
        """;

    assertThatThrownBy(() -> catalogFrom(json))
        .isInstanceOf(IllegalStateException.class)
        .hasMessageContaining("does not fill every gap");
  }

  @Test
  void refusesAMatchWithoutOneEndingPerBeginning() {
    String json =
        """
        [{"slug":"t","group":"G","title":"T","summary":"S","intro":[],"exercises":[
          {"type":"MATCH","level":"EASY","sentence":"Match.","options":["You must","You can"],
           "answers":["go."],"explanation":"E"}]}]
        """;

    assertThatThrownBy(() -> catalogFrom(json))
        .isInstanceOf(IllegalStateException.class)
        .hasMessageContaining("one different ending");
  }

  @Test
  void refusesAPickWhoseAnswerIsNotOneOfTheSentences() {
    String json =
        """
        [{"slug":"t","group":"G","title":"T","summary":"S","intro":[],"exercises":[
          {"type":"PICK","level":"EASY","sentence":"Which is correct?",
           "options":["I saw it.","I seen it."],"answers":["I see it."],"explanation":"E"}]}]
        """;

    assertThatThrownBy(() -> catalogFrom(json))
        .isInstanceOf(IllegalStateException.class)
        .hasMessageContaining("not one of the options");
  }

  @ParameterizedTest
  @CsvSource({
    "mustn't, true",
    "Mustn’t, true",
    "'  must   not ', true",
    "must, false",
    "'', false",
  })
  void acceptsAnyValidAnswerIgnoringCaseSpacesAndApostrophes(String answer, boolean accepted) {
    Exercise exercise =
        new Exercise(
            ExerciseType.TYPE,
            Difficulty.EASY,
            "You ___ go.",
            null,
            List.of("mustn't", "must not"),
            "E");

    assertThat(exercise.accepts(answer)).isEqualTo(accepted);
    assertThat(exercise.accepts(null)).isFalse();
  }

  private GrammarCatalog catalogFrom(String json) throws IOException {
    return new GrammarCatalog(
        objectMapper, new ByteArrayResource(json.getBytes(StandardCharsets.UTF_8)));
  }
}
