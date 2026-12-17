package com.renzo.listenup.stats;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import com.renzo.listenup.clip.ClipRepository;
import com.renzo.listenup.grammar.GrammarCatalog;
import com.renzo.listenup.grammar.GrammarTopic.Difficulty;
import com.renzo.listenup.grammar.GrammarTopic.Exercise;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

class StatsApiIntegrationTest extends IntegrationTest {

  @Autowired private ClipRepository clips;
  @Autowired private GrammarCatalog grammar;

  @Test
  void statsRequireSignIn() {
    assertThat(rest.getForEntity("/api/stats/me", String.class).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void summarizesTheAttemptsOfTheUser() {
    clips.deleteAll();
    long clip = createClip("I really like this song.");
    TestRestTemplate user = newUser();
    check(user, clip, "I really like this song");
    check(user, clip, "I like this sang");
    check(user, clip, "I like this");
    check(newUser(), clip, "nothing right");

    JsonNode stats = user.getForObject("/api/stats/me?timezone=UTC", JsonNode.class);

    assertThat(stats.get("streakDays").asInt()).isEqualTo(1);
    assertThat(stats.get("totalXp").asLong()).isEqualTo(20);
    JsonNode words = stats.get("mostMissedWords");
    assertThat(words.get(0).get("word").asText()).isEqualTo("really");
    assertThat(words.get(0).get("count").asLong()).isEqualTo(2);
    assertThat(words.findValuesAsText("word")).containsExactly("really", "song");
    JsonNode thisWeek = stats.get("weeks").get(7);
    LocalDate monday =
        LocalDate.now(ZoneOffset.UTC).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    assertThat(stats.get("weeks")).hasSize(8);
    assertThat(thisWeek.get("weekStart").asText()).isEqualTo(monday.toString());
    assertThat(thisWeek.get("attempts").asInt()).isEqualTo(3);
  }

  @Test
  void grammarCardsAndSoundsCountForTheStreakAndTheXp() {
    TestRestTemplate user = newUser();
    // Una ronda de gramática con todo bien: 1 XP por acierto.
    List<Exercise> exercises = grammar.get("obligation").exercises();
    List<Map<String, Object>> answers =
        IntStream.range(0, exercises.size())
            .filter(index -> exercises.get(index).level() == Difficulty.EASY)
            .limit(10)
            .mapToObj(index ->
                Map.<String, Object>of(
                    "index", index, "answer", exercises.get(index).answers().getFirst()))
            .toList();
    user.postForObject(
        "/api/grammar/topics/obligation/attempts",
        Map.of("level", "EASY", "answers", answers),
        JsonNode.class);
    // Una tarjeta que tocaba: 1 XP. Otra vez la misma, ya no toca: nada.
    long word =
        user.postForObject(
                "/api/vocabulary",
                Map.of("word", "tired", "translation", "cansado", "exampleSentence", "I am tired."),
                JsonNode.class)
            .get("id")
            .asLong();
    user.postForObject(
        "/api/vocabulary/" + word + "/review", Map.of("known", true), JsonNode.class);
    user.postForObject(
        "/api/vocabulary/" + word + "/review", Map.of("known", true), JsonNode.class);
    // Sonidos: 1 XP por acierto, como mucho 10 al día.
    for (int i = 0; i < 12; i++) {
      user.postForEntity("/api/activity/sound", null, Void.class);
    }

    JsonNode stats = user.getForObject("/api/stats/me?timezone=UTC", JsonNode.class);

    assertThat(stats.get("streakDays").asInt()).isEqualTo(1);
    assertThat(stats.get("totalXp").asLong()).isEqualTo(answers.size() + 1 + 10);
    // Lo de hoy, por tipo (el plan de la portada lo usa para marcar lo hecho).
    JsonNode today = stats.get("today");
    assertThat(today.get("GRAMMAR").asInt()).isEqualTo(1);
    assertThat(today.get("CARDS").asInt()).isEqualTo(1);
    assertThat(today.get("SOUNDS").asInt()).isEqualTo(12);
    assertThat(today.has("DICTATION")).isFalse();
    // Todo se hizo hoy: el XP de hoy es el total.
    assertThat(stats.get("todayXp").asLong()).isEqualTo(stats.get("totalXp").asLong());
    // Nada de esto es un dictado: no cambia la precisión.
    assertThat(stats.get("weeks").get(7).get("averageAccuracy").asDouble()).isZero();
    assertThat(rest.postForEntity("/api/activity/sound", null, String.class).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void rejectsAnUnknownTimeZone() {
    ResponseEntity<String> response =
        newUser().getForEntity("/api/stats/me?timezone=Mars/Base", String.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
  }
}
