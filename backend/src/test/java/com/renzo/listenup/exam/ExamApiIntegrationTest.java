package com.renzo.listenup.exam;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import com.renzo.listenup.clip.ClipRepository;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;

class ExamApiIntegrationTest extends IntegrationTest {

  @Autowired private ClipRepository clips;

  @Test
  void examRequiresSignIn() {
    assertThat(rest.getForEntity("/api/exam/clips", String.class).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void grammarPartRequiresSignIn() {
    assertThat(rest.getForEntity("/api/exam/grammar", String.class).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void picksTenDifferentGrammarExercisesThatTheTopicCheckCanCorrect() {
    var user = newUser();

    JsonNode exam = user.getForObject("/api/exam/grammar", JsonNode.class);

    Set<String> picked = new HashSet<>();
    exam.forEach(e -> picked.add(e.get("slug").asText() + "#" + e.get("index").asInt()));
    assertThat(picked).hasSize(10);
    // Los campos, no el texto: una frase puede decir "Match the questions with their answers."
    exam.forEach(e -> assertThat(e.has("answers") || e.has("explanation")).isFalse());

    JsonNode first = exam.get(0);
    JsonNode check =
        user.postForObject(
            "/api/grammar/topics/"
                + first.get("slug").asText()
                + "/exercises/"
                + first.get("index").asInt()
                + "/check",
            Map.of("answer", "nope"),
            JsonNode.class);
    assertThat(check.get("correct").asBoolean()).isFalse();
  }

  @Test
  void savesTheResultsAndListsTheLatestFirst() {
    var user = newUser();
    user.postForObject(
        "/api/exam/results",
        Map.of(
            "listeningScore", 4.5, "grammarRight", 6, "grammarTotal", 10, "estimatedLevel", "A2"),
        JsonNode.class);
    user.postForObject(
        "/api/exam/results",
        Map.of("listeningScore", 7, "grammarRight", 8, "grammarTotal", 10, "estimatedLevel", "B1"),
        JsonNode.class);

    JsonNode results = user.getForObject("/api/exam/results", JsonNode.class);

    assertThat(results).hasSize(2);
    assertThat(results.get(0).get("estimatedLevel").asText()).isEqualTo("B1");
    assertThat(results.get(1).get("listeningScore").asDouble()).isEqualTo(4.5);
    // Cuenta como práctica de hoy para la racha.
    assertThat(user.getForObject("/api/stats/me?timezone=UTC", JsonNode.class).get("streakDays"))
        .hasToString("1");
    // Otro usuario no ve nada; sin sesión, nada; y una nota imposible se rechaza.
    assertThat(newUser().getForObject("/api/exam/results", JsonNode.class)).isEmpty();
    assertThat(rest.getForEntity("/api/exam/results", String.class).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
    assertThat(
            user.postForEntity(
                    "/api/exam/results",
                    Map.of("listeningScore", 3, "grammarRight", 9, "grammarTotal", 5),
                    String.class)
                .getStatusCode())
        .isEqualTo(HttpStatus.BAD_REQUEST);
  }

  @Test
  void picksTenDifferentClipsWithoutTranscript() {
    clips.deleteAll();
    for (int i = 0; i < 12; i++) {
      createClip("Sentence number " + i + ".");
    }

    JsonNode exam = newUser().getForObject("/api/exam/clips", JsonNode.class);

    Set<Long> ids = new HashSet<>();
    exam.forEach(clip -> ids.add(clip.get("id").asLong()));
    assertThat(ids).hasSize(10);
    assertThat(exam.toString()).doesNotContain("transcript", "Sentence");
  }

  @Test
  void returnsAllClipsWhenThereAreFewerThanTen() {
    clips.deleteAll();
    createClip("Only one.");

    assertThat(newUser().getForObject("/api/exam/clips", JsonNode.class)).hasSize(1);
  }
}
