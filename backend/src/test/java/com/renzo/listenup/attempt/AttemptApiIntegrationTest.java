package com.renzo.listenup.attempt;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import com.renzo.listenup.clip.ClipRepository;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

class AttemptApiIntegrationTest extends IntegrationTest {

  private static final String TRANSCRIPT = "I'm going to tell you a wonderful secret.";

  @Autowired private ClipRepository clips;

  private long demoClip;
  private long privateClip;

  @BeforeEach
  void createClips() {
    clips.deleteAll();
    demoClip = createClip(true);
    privateClip = createClip(false);
  }

  private long createClip(boolean demo) {
    long collectionId =
        rest.getForObject("/api/collections", JsonNode.class).get(0).get("id").asLong();
    Map<String, Object> request = new HashMap<>();
    request.put("collectionId", collectionId);
    request.put("youtubeUrl", "TESTVIDEO01");
    request.put("startSeconds", 10);
    request.put("endSeconds", 15);
    request.put("transcript", TRANSCRIPT);
    request.put("level", "B1");
    request.put("accent", "US");
    request.put("sourceName", "Test channel");
    request.put("sourceUrl", "https://www.youtube.com/watch?v=TESTVIDEO01");
    request.put("demo", demo);
    request.put("hints", List.of("secret"));
    return admin().postForObject("/api/admin/clips", request, JsonNode.class).get("id").asLong();
  }

  private ResponseEntity<JsonNode> check(long clipId, String answer) {
    Map<String, Object> request = Map.of("answer", answer, "hintsUsed", 0, "replays", 1);
    return rest.postForEntity("/api/clips/" + clipId + "/check", request, JsonNode.class);
  }

  @Test
  void aCorrectAnswerPassesAndReturnsTheTranscript() {
    JsonNode result = check(demoClip, "i am going to tell you a wonderful secret").getBody();

    assertThat(result.get("passed").asBoolean()).isTrue();
    assertThat(result.get("accuracy").asDouble()).isEqualTo(1.0);
    assertThat(result.get("transcript").asText()).isEqualTo(TRANSCRIPT);
    assertThat(result.get("tokens").findValuesAsText("status")).containsOnly("CORRECT");
  }

  @Test
  void aPassedAnswerShowsTheCorrectWordNextToEachMistake() {
    JsonNode result = check(demoClip, "I'm going to tell you a wonderfull secret").getBody();

    JsonNode misspelled = result.get("tokens").get(7);
    assertThat(result.get("passed").asBoolean()).isTrue();
    assertThat(misspelled.get("status").asText()).isEqualTo("MISSPELLED");
    assertThat(misspelled.get("text").asText()).isEqualTo("wonderfull");
    assertThat(misspelled.get("expected").asText()).isEqualTo("wonderful");
  }

  @Test
  void aFinishedSceneShowsTheAnswerAndCountsAsRevealedIfFailed() {
    TestRestTemplate user = newUser();

    JsonNode failed = check(user, demoClip, "I'm going to sing");

    // Terminada la escena se ve lo que se decía, aunque no se haya superado...
    assertThat(failed.get("passed").asBoolean()).isFalse();
    assertThat(failed.get("transcript").asText()).isEqualTo(TRANSCRIPT);
    assertThat(failed.get("tokens").findValuesAsText("expected")).contains("tell", "secret");
    // Fallar otra vez seguida no rompe nada (las partes reveladas se vuelven a guardar).
    assertThat(check(user, demoClip, "I'm going to sing").get("passed").asBoolean()).isFalse();
    // ...y cuenta como "Show answer" de cada parte: el siguiente acierto da menos XP.
    assertThat(check(user, demoClip, TRANSCRIPT).get("xp").asInt()).isEqualTo(20 - 2 * 3);
  }

  @Test
  void aFailedAnswerMarksTheGapsWithoutText() {
    JsonNode result = check(demoClip, "going to tell you a secret").getBody();

    assertThat(result.get("passed").asBoolean()).isFalse();
    assertThat(result.get("accuracy").asDouble()).isEqualTo(6.0 / 9.0);
    assertThat(result.get("tokens").findValuesAsText("status"))
        .containsExactly(
            "MISSING", "MISSING", "CORRECT", "CORRECT", "CORRECT", "CORRECT", "CORRECT", "MISSING",
            "CORRECT");
    assertThat(result.get("tokens").get(0).has("text")).isFalse();
  }

  @Test
  void returnsTheStatusOfEachBoxWithoutTheWords() {
    List<String> boxes = List.of("I'm", "going", "", "tell", "you", "a", "wonderfull", "cat");
    JsonNode line =
        rest.postForObject(
            "/api/clips/" + demoClip + "/lines/0/check",
            Map.of("answer", "x", "words", boxes),
            JsonNode.class);

    assertThat(line.get("boxes").toString())
        .isEqualTo(
            "[\"CORRECT\",\"CORRECT\",\"MISSING\",\"CORRECT\",\"CORRECT\",\"CORRECT\","
                + "\"MISSPELLED\",\"WRONG\"]");
    assertThat(line.has("transcript")).isFalse();
  }

  @Test
  void revealReturnsTheTranscript() {
    JsonNode result =
        rest.postForObject("/api/clips/" + demoClip + "/reveal", null, JsonNode.class);

    assertThat(result.get("transcript").asText()).isEqualTo(TRANSCRIPT);
  }

  @Test
  void guestsCanOnlyPracticeDemoClips() {
    ResponseEntity<JsonNode> checked = check(privateClip, "anything");
    ResponseEntity<JsonNode> revealed =
        rest.postForEntity("/api/clips/" + privateClip + "/reveal", null, JsonNode.class);

    assertThat(checked.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    assertThat(checked.getBody().get("detail").asText()).isEqualTo("Sign in to practice this clip");
    assertThat(revealed.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    assertThat(revealed.getBody().has("transcript")).isFalse();
  }

  @Test
  void signedInUsersCanPracticeAnyClip() {
    JsonNode result =
        admin().postForObject("/api/clips/" + privateClip + "/reveal", null, JsonNode.class);

    assertThat(result.get("transcript").asText()).isEqualTo(TRANSCRIPT);
  }

  @Test
  void signedInUsersEarnXpAndGuestsDoNot() {
    JsonNode asUser = check(newUser(), demoClip, TRANSCRIPT);
    JsonNode asGuest = check(rest, demoClip, TRANSCRIPT);

    assertThat(asUser.get("xp").asInt()).isEqualTo(20);
    assertThat(asGuest.has("xp")).isFalse();
  }

  @Test
  void rejectsAnAnswerLongerThanFiveHundredCharacters() {
    ResponseEntity<JsonNode> response = check(demoClip, "a".repeat(501));

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(response.getBody().get("errors").has("answer")).isTrue();
  }

  @Test
  void returnsNotFoundForAnUnknownClip() {
    assertThat(check(999_999, "hello").getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
  }

  private ResponseEntity<String> checkLine(long clipId, int line, String answer) {
    return rest.postForEntity(
        "/api/clips/" + clipId + "/lines/" + line + "/check",
        Map.of("answer", answer),
        String.class);
  }

  @Test
  void aLineCanBeCheckedOnItsOwnWithoutLeakingIt() {
    ResponseEntity<String> passed =
        checkLine(demoClip, 0, "I'm going to tell you a wonderful secret");
    ResponseEntity<String> failed = checkLine(demoClip, 0, "I'm going to sing");

    assertThat(passed.getBody()).contains("\"passed\":true", TRANSCRIPT);
    assertThat(failed.getBody())
        .contains("\"passed\":false")
        .doesNotContain("transcript", "expected", "wonderful", "secret");
  }

  @Test
  void checkingALineDoesNotSaveAnAttempt() {
    TestRestTemplate user = newUser();

    user.postForObject(
        "/api/clips/" + demoClip + "/lines/0/check", Map.of("answer", "hello"), JsonNode.class);

    assertThat(user.getForObject("/api/progress/me", JsonNode.class).get("attempts").asLong())
        .isZero();
  }

  @Test
  void lineChecksFollowTheGuestRulesAndNeedAnExistingLine() {
    assertThat(checkLine(privateClip, 0, "hello").getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
    assertThat(checkLine(demoClip, 1, "hello").getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
  }

  @Test
  void aSingleWordCanBeRevealedWithoutItsPunctuation() {
    String url = "/api/clips/" + demoClip + "/lines/0/words/";

    assertThat(rest.postForObject(url + "0/reveal", null, JsonNode.class).get("word").asText())
        .isEqualTo("I'm");
    assertThat(rest.postForObject(url + "7/reveal", null, JsonNode.class).get("word").asText())
        .isEqualTo("secret");
    assertThat(rest.postForEntity(url + "8/reveal", null, String.class).getStatusCode())
        .isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(
            rest.postForEntity(
                    "/api/clips/" + privateClip + "/lines/0/words/0/reveal", null, String.class)
                .getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void aSingleLineCanBeRevealed() {
    JsonNode line =
        rest.postForObject("/api/clips/" + demoClip + "/lines/0/reveal", null, JsonNode.class);
    ResponseEntity<String> privateLine =
        rest.postForEntity("/api/clips/" + privateClip + "/lines/0/reveal", null, String.class);
    ResponseEntity<String> missingLine =
        rest.postForEntity("/api/clips/" + demoClip + "/lines/5/reveal", null, String.class);

    assertThat(line.get("transcript").asText()).isEqualTo(TRANSCRIPT);
    assertThat(privateLine.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    assertThat(missingLine.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
  }

  @Test
  void checksEachBoxAgainstItsWordWhenTheBoxesAreSent() {
    // "I'm going to tell you a wonderful secret." = 8 huecos. Solo la última casilla y "you".
    List<String> boxes = List.of("", "", "", "", "you", "", "", "secret");
    Map<String, Object> request = Map.of("answer", "you secret", "words", boxes);

    JsonNode line =
        rest.postForObject("/api/clips/" + demoClip + "/lines/0/check", request, JsonNode.class);
    JsonNode scene =
        rest.postForObject(
            "/api/clips/" + demoClip + "/check",
            Map.of("answer", "you secret", "hintsUsed", 0, "replays", 0, "words", boxes),
            JsonNode.class);

    for (JsonNode result : List.of(line, scene)) {
      JsonNode tokens = result.get("tokens");
      // "I'm" son dos palabras (i am): 9 en total, 2 bien.
      assertThat(tokens).hasSize(9);
      assertThat(tokens.get(5).get("status").asText()).isEqualTo("CORRECT");
      assertThat(tokens.get(8).get("status").asText()).isEqualTo("CORRECT");
      assertThat(result.get("accuracy").asDouble()).isEqualTo(2 / 9.0);
    }
  }

  @Test
  void needsOneBoxPerWord() {
    Map<String, Object> request = Map.of("answer", "secret", "words", List.of("secret"));

    assertThat(
            rest.postForEntity("/api/clips/" + demoClip + "/lines/0/check", request, String.class)
                .getStatusCode())
        .isEqualTo(HttpStatus.BAD_REQUEST);
  }

  @Test
  void aRevealedPartCostsXpEvenAfterReloadingThePage() {
    TestRestTemplate user = newUser();
    // Ve la respuesta de la parte dos veces: cuenta una sola.
    user.postForObject("/api/clips/" + demoClip + "/lines/0/reveal", null, JsonNode.class);
    user.postForObject("/api/clips/" + demoClip + "/lines/0/reveal", null, JsonNode.class);

    // Tras recargar, el navegador ya no sabe nada de esa parte: manda 0 pistas.
    assertThat(check(user, demoClip, TRANSCRIPT).get("xp").asInt()).isEqualTo(20 - 2 * 3);
    // Ya contada: el siguiente acierto vuelve a dar el XP completo.
    assertThat(check(user, demoClip, TRANSCRIPT).get("xp").asInt()).isEqualTo(20);
  }

  @Test
  void helpedWordsCostXpEvenIfTheBrowserSaysNoHintsWereUsed() {
    TestRestTemplate user = newUser();
    String help = "/api/clips/" + demoClip + "/lines/0/words/7/reveal";
    // Pedir la misma palabra dos veces cuenta una sola.
    user.postForObject(help, null, JsonNode.class);
    user.postForObject(help, null, JsonNode.class);

    // El navegador manda 0 pistas; el servidor sabe que fue 1.
    assertThat(check(user, demoClip, TRANSCRIPT).get("xp").asInt())
        .isEqualTo(20 - XpCalculator.HINT_PENALTY);
    // Ya contada: el siguiente acierto vuelve a dar el XP completo.
    assertThat(check(user, demoClip, TRANSCRIPT).get("xp").asInt()).isEqualTo(20);
  }

  @Test
  void aSceneMostlyDoneWithHelpIsNotPassed() {
    TestRestTemplate user = newUser();
    // 3 de las 8 palabras con "Help": más de la cuarta parte.
    for (int word = 0; word < 3; word++) {
      user.postForObject(
          "/api/clips/" + demoClip + "/lines/0/words/" + word + "/reveal", null, JsonNode.class);
    }

    JsonNode result = check(user, demoClip, TRANSCRIPT);

    assertThat(result.get("accuracy").asDouble()).isEqualTo(1.0);
    assertThat(result.get("passed").asBoolean()).isFalse();
  }

  @Test
  void wordsLeftBlankInARevealedPartAreNotMissedWords() {
    TestRestTemplate user = newUser();
    user.postForObject("/api/clips/" + demoClip + "/lines/0/reveal", null, JsonNode.class);
    // Antes de ver la respuesta había escrito "you" bien y "secret" mal; lo demás, en blanco.
    List<String> boxes = List.of("", "", "", "", "you", "", "", "secrat");
    user.postForObject(
        "/api/clips/" + demoClip + "/check",
        Map.of("answer", "you secrat", "hintsUsed", 0, "replays", 0, "words", boxes),
        JsonNode.class);

    JsonNode stats = user.getForObject("/api/stats/me?timezone=UTC", JsonNode.class);

    assertThat(stats.get("mostMissedWords").findValuesAsText("word")).containsExactly("secret");
  }
}
