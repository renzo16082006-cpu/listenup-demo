package com.renzo.listenup.grammar;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import com.renzo.listenup.grammar.GrammarTopic.Difficulty;
import com.renzo.listenup.grammar.GrammarTopic.Exercise;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

class GrammarApiIntegrationTest extends IntegrationTest {

  private static final String TOPIC = "/api/grammar/topics/obligation";

  @Autowired private GrammarCatalog catalog;

  @Test
  void guestsCanReadTheTopicsWithTheirLevelsAndARound() {
    JsonNode topics = rest.getForObject("/api/grammar/topics", JsonNode.class);
    assertThat(topics).hasSizeGreaterThan(4);
    assertThat(topics.get(0).get("group").asText()).isEqualTo("Basic");
    JsonNode levels = bySlug(topics, "obligation").get("levels");
    List<String> names = new ArrayList<>();
    levels.forEach(level -> names.add(level.get("level").asText()));
    assertThat(names).containsExactly("EASY", "MEDIUM", "HARD");
    assertThat(levels.get(0).get("exerciseCount").asInt()).isPositive();
    assertThat(levels.get(0).get("steps")).hasSize(stepCount(Difficulty.EASY));
    assertThat(levels.get(0).get("steps").get(0).get("bestCorrect").isNull()).isTrue();

    JsonNode topic = rest.getForObject(TOPIC, JsonNode.class);
    assertThat(topic.get("level").asText()).isEqualTo("EASY");
    assertThat(topic.get("step").asInt()).isZero();
    assertThat(topic.get("stepCount").asInt()).isEqualTo(stepCount(Difficulty.EASY));
    JsonNode first = topic.get("exercises").get(0);
    assertThat(exercise(first).level()).isEqualTo(Difficulty.EASY);
    // Las respuestas y explicaciones no llegan antes de contestar.
    assertThat(first.has("answers")).isFalse();
    assertThat(first.has("explanation")).isFalse();
  }

  @Test
  void eachRoundHasExercisesOfTheChosenLevelOnly() {
    JsonNode round = rest.getForObject(TOPIC + "?level=HARD", JsonNode.class);

    assertThat(round.get("exercises"))
        .isNotEmpty()
        .allSatisfy(each -> assertThat(exercise(each).level()).isEqualTo(Difficulty.HARD));
    assertThat(rest.getForEntity(TOPIC + "?level=EXPERT", String.class).getStatusCode())
        .isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(rest.getForEntity(TOPIC + "?step=99", String.class).getStatusCode())
        .isEqualTo(HttpStatus.NOT_FOUND);
  }

  @Test
  void aRoundPrefersTheExercisesNotSeenInTheLastRounds() {
    List<Integer> easy = pool(Difficulty.EASY);
    // Todos vistos menos 3: esos 3 salen siempre; el resto de la ronda, de los vistos.
    List<Integer> unseen = easy.subList(0, 3);
    String seen =
        easy.subList(3, easy.size()).stream().map(String::valueOf).collect(Collectors.joining(","));
    for (int i = 0; i < 5; i++) {
      JsonNode round = rest.getForObject(TOPIC + "?seen=" + seen, JsonNode.class);
      Set<Integer> indexes = new HashSet<>();
      round.get("exercises").forEach(each -> indexes.add(each.get("index").asInt()));
      assertThat(indexes)
          .containsAll(unseen)
          .hasSize(GrammarService.roundSize(obligation(), Difficulty.EASY));
    }
  }

  @Test
  void eachExerciseIsCorrectedOnTheServerWithItsExplanation() {
    String url = TOPIC + "/exercises/0/check";
    TestRestTemplate user = newUser();

    JsonNode wrong = user.postForObject(url, Map.of("answer", "should"), JsonNode.class);
    JsonNode right = user.postForObject(url, Map.of("answer", "Mustn’t "), JsonNode.class);

    assertThat(wrong.get("correct").asBoolean()).isFalse();
    assertThat(wrong.get("answer").asText()).isEqualTo("mustn't");
    assertThat(wrong.get("explanation").asText()).isNotBlank();
    assertThat(right.get("correct").asBoolean()).isTrue();
    assertThat(
            user.postForEntity(TOPIC + "/exercises/99/check", Map.of("answer", "x"), String.class)
                .getStatusCode())
        .isEqualTo(HttpStatus.NOT_FOUND);
    // La corrección trae la respuesta: sin sesión, nada.
    assertThat(rest.postForEntity(url, Map.of("answer", "x"), String.class).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void theExercisesAndTheirOptionsAreShuffled() {
    boolean optionsShuffled = false;
    Set<Integer> firstExercises = new HashSet<>();
    // Con 3 opciones, 20 veces seguidas en el orden original sería casualidad (1 entre 6^20).
    for (int i = 0; i < 20; i++) {
      JsonNode round = rest.getForObject(TOPIC, JsonNode.class).get("exercises");
      firstExercises.add(round.get(0).get("index").asInt());
      JsonNode choice = firstOfType(round, "CHOICE");
      if (choice == null) {
        continue;
      }
      List<String> received = new ArrayList<>();
      choice.get("options").forEach(option -> received.add(option.asText()));
      assertThat(received).containsExactlyInAnyOrderElementsOf(exercise(choice).options());
      optionsShuffled |= !received.equals(exercise(choice).options());
    }
    assertThat(optionsShuffled).isTrue();
    // La ronda no empieza siempre por el mismo ejercicio.
    assertThat(firstExercises).hasSizeGreaterThan(1);
  }

  @Test
  void aMatchKeepsTheBeginningsInOrderAndSendsTheEndingsWithoutTheAnswer() {
    JsonNode match = null;
    // Una ronda saca 10 del banco del nivel: puede que no salga el de unir, así que se pide otra.
    for (int i = 0; i < 30 && match == null; i++) {
      match =
          firstOfType(
              rest.getForObject(TOPIC + "?level=MEDIUM", JsonNode.class).get("exercises"), "MATCH");
    }

    assertThat(match).isNotNull();
    Exercise original = exercise(match);
    List<String> beginnings = new ArrayList<>();
    match.get("options").forEach(option -> beginnings.add(option.asText()));
    List<String> endings = new ArrayList<>();
    match.get("matches").forEach(ending -> endings.add(ending.asText()));
    assertThat(beginnings).isEqualTo(original.options());
    assertThat(endings)
        .containsExactlyInAnyOrderElementsOf(Exercise.parts(original.answers().getFirst()));
    assertThat(match.has("answers")).isFalse();
  }

  @Test
  void acceptsTheLongAnswerOfEveryMatch() {
    // Las de unir mitades juntan todos los finales y pasaban del límite antiguo de 100 caracteres.
    TestRestTemplate user = newUser();
    for (GrammarTopic topic : catalog.all()) {
      List<Exercise> exercises = topic.exercises();
      for (int index = 0; index < exercises.size(); index++) {
        if (exercises.get(index).type() == GrammarTopic.ExerciseType.MATCH) {
          String url = "/api/grammar/topics/" + topic.slug() + "/exercises/" + index + "/check";
          Map<String, String> request = Map.of("answer", exercises.get(index).answers().getFirst());
          JsonNode check = user.postForObject(url, request, JsonNode.class);
          assertThat(check.get("correct").asBoolean()).as(url).isTrue();
        }
      }
    }
  }

  @Test
  void anUnknownTopicIsNotFound() {
    assertThat(rest.getForEntity("/api/grammar/topics/nope", String.class).getStatusCode())
        .isEqualTo(HttpStatus.NOT_FOUND);
  }

  @Test
  void savingAScoreRequiresSignIn() {
    Map<String, Object> request = Map.of("level", "EASY", "answers", List.of());
    assertThat(rest.postForEntity(TOPIC + "/attempts", request, String.class).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void theServerCorrectsTheStepAndKeepsTheBestScoreOfEachStep() {
    TestRestTemplate user = newUser();
    List<Map<String, Object>> correct = correctStep(Difficulty.EASY, 0);
    List<Map<String, Object>> twoWrong = new ArrayList<>(correct);
    twoWrong.set(0, answer(correct.get(0), "nope"));
    twoWrong.set(1, answer(correct.get(1), null));

    JsonNode first = submit(user, "EASY", 0, twoWrong);
    assertThat(first.get("correct").asInt()).isEqualTo(correct.size() - 2);
    assertThat(first.get("total").asInt()).isEqualTo(correct.size());

    assertThat(submit(user, "EASY", 0, correct).get("bestCorrect").asInt())
        .isEqualTo(correct.size());
    // Una nota peor no borra la mejor.
    JsonNode worse = submit(user, "EASY", 0, allWrong(correct));
    assertThat(worse.get("correct").asInt()).isZero();
    assertThat(worse.get("bestCorrect").asInt()).isEqualTo(correct.size());

    JsonNode steps =
        bySlug(user.getForObject("/api/grammar/topics", JsonNode.class), "obligation")
            .get("levels")
            .get(0)
            .get("steps");
    assertThat(steps.get(0).get("bestCorrect").asInt()).isEqualTo(correct.size());
    assertThat(steps.get(0).get("total").asInt()).isEqualTo(correct.size());
    assertThat(steps.get(1).get("bestCorrect").isNull()).isTrue();
  }

  @Test
  void aStepOpensOnlyWhenThePreviousOneIsPassedWithEightOutOfTen() {
    TestRestTemplate user = newUser();
    List<Map<String, Object>> easy = correctStep(Difficulty.EASY, 0);

    // Sin aprobar Easy 1, ni Easy 2 ni Medium (aunque se acierte todo).
    assertThat(post(user, "EASY", 1, correctStep(Difficulty.EASY, 1)))
        .isEqualTo(HttpStatus.FORBIDDEN);
    assertThat(post(user, "MEDIUM", 0, correctStep(Difficulty.MEDIUM, 0)))
        .isEqualTo(HttpStatus.FORBIDDEN);
    // Con la mitad bien, Easy 2 sigue cerrado; con todo bien, se abre.
    List<Map<String, Object>> half = new ArrayList<>(allWrong(easy));
    for (int i = 0; i < easy.size() / 2; i++) {
      half.set(i, easy.get(i));
    }
    submit(user, "EASY", 0, half);
    assertThat(post(user, "EASY", 1, correctStep(Difficulty.EASY, 1)))
        .isEqualTo(HttpStatus.FORBIDDEN);
    submit(user, "EASY", 0, easy);
    // Medium no se abre hasta aprobar todos los pasos de Easy.
    assertThat(post(user, "MEDIUM", 0, correctStep(Difficulty.MEDIUM, 0)))
        .isEqualTo(HttpStatus.FORBIDDEN);
    for (int step = 1; step < stepCount(Difficulty.EASY); step++) {
      assertThat(post(user, "EASY", step, correctStep(Difficulty.EASY, step)))
          .isEqualTo(HttpStatus.OK);
    }
    assertThat(post(user, "MEDIUM", 0, correctStep(Difficulty.MEDIUM, 0))).isEqualTo(HttpStatus.OK);
  }

  @Test
  void needsOneAnswerForEachDifferentExerciseOfTheStep() {
    TestRestTemplate user = newUser();
    List<Map<String, Object>> easy = correctStep(Difficulty.EASY, 0);
    List<Map<String, Object>> repeated = new ArrayList<>(easy);
    repeated.set(1, easy.get(0));
    List<Map<String, Object>> otherLevel = new ArrayList<>(easy);
    otherLevel.set(0, correctStep(Difficulty.HARD, 0).get(0));

    for (List<Map<String, Object>> answers :
        List.of(easy.subList(1, easy.size()), repeated, otherLevel)) {
      assertThat(post(user, "EASY", 0, answers)).isEqualTo(HttpStatus.BAD_REQUEST);
    }
  }

  private static JsonNode firstOfType(JsonNode round, String type) {
    for (JsonNode exercise : round) {
      if (exercise.get("type").asText().equals(type)) {
        return exercise;
      }
    }
    return null;
  }

  private Exercise exercise(JsonNode view) {
    return catalog.get("obligation").exercises().get(view.get("index").asInt());
  }

  private static JsonNode bySlug(JsonNode topics, String slug) {
    for (JsonNode topic : topics) {
      if (topic.get("slug").asText().equals(slug)) {
        return topic;
      }
    }
    throw new AssertionError("No topic " + slug);
  }

  private GrammarTopic obligation() {
    return catalog.get("obligation");
  }

  private int stepCount(Difficulty level) {
    return GrammarService.stepCount(obligation(), level);
  }

  private List<Integer> pool(Difficulty level) {
    List<Exercise> exercises = obligation().exercises();
    return IntStream.range(0, exercises.size())
        .filter(index -> exercises.get(index).level() == level)
        .boxed()
        .toList();
  }

  /** Una ronda bien contestada (cualquier paso vale con cualquier ronda del nivel). */
  private List<Map<String, Object>> correctStep(Difficulty level, int step) {
    List<Exercise> exercises = obligation().exercises();
    return pool(level).stream()
        .limit(GrammarService.roundSize(obligation(), level))
        .map(index -> answer(Map.of("index", index), exercises.get(index).answers().getFirst()))
        .toList();
  }

  private static List<Map<String, Object>> allWrong(List<Map<String, Object>> round) {
    return round.stream().map(each -> answer(each, "nope")).toList();
  }

  private static Map<String, Object> answer(Map<String, Object> exercise, String answer) {
    Map<String, Object> result = new HashMap<>();
    result.put("index", exercise.get("index"));
    result.put("answer", answer);
    return result;
  }

  private JsonNode submit(
      TestRestTemplate user, String level, int step, List<Map<String, Object>> answers) {
    Map<String, Object> request = Map.of("level", level, "step", step, "answers", answers);
    return user.postForObject(TOPIC + "/attempts", request, JsonNode.class);
  }

  private HttpStatusCode post(
      TestRestTemplate user, String level, int step, List<Map<String, Object>> answers) {
    Map<String, Object> request = Map.of("level", level, "step", step, "answers", answers);
    return user.postForEntity(TOPIC + "/attempts", request, String.class).getStatusCode();
  }
}
