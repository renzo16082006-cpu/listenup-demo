package com.renzo.listenup.vocabulary;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

class VocabularyApiIntegrationTest extends IntegrationTest {

  private TestRestTemplate user;

  @BeforeEach
  void setUp() {
    user = newUser();
  }

  private ResponseEntity<JsonNode> add(TestRestTemplate client, String word, Long clipId) {
    Map<String, Object> request = new HashMap<>();
    request.put("word", word);
    request.put("translation", "ubicuo");
    request.put("exampleSentence", "Phones are ubiquitous.");
    request.put("clipId", clipId);
    return client.postForEntity("/api/vocabulary", request, JsonNode.class);
  }

  @Test
  void anyoneCanSeeTheFiveWordsOfTheDay() {
    JsonNode words = rest.getForObject("/api/daily-words", JsonNode.class);

    assertThat(words).hasSize(5);
    assertThat(words.get(0).get("meaningEs").asText()).isNotBlank();
  }

  @Test
  void vocabularyRequiresSignIn() {
    assertThat(rest.getForEntity("/api/vocabulary", String.class).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void savesAWordAndListsIt() {
    long clip = createClip("Phones are ubiquitous.");

    ResponseEntity<JsonNode> created = add(user, "  Ubiquitous ", clip);
    JsonNode list = user.getForObject("/api/vocabulary", JsonNode.class);

    assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    assertThat(list).hasSize(1);
    assertThat(list.get(0).get("word").asText()).isEqualTo("ubiquitous");
    assertThat(list.get(0).get("translation").asText()).isEqualTo("ubicuo");
    assertThat(list.get(0).get("clipId").asLong()).isEqualTo(clip);
  }

  @Test
  void aWordCanOnlyBeSavedOnce() {
    add(user, "don't", null);

    assertThat(add(user, "Don’t", null).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
  }

  @Test
  void savesShortExpressionsLikeThePhrasalVerbsOfTheDay() {
    // Entre las palabras del día hay expresiones: deben poder guardarse.
    assertThat(add(user, "run out of", null).getStatusCode()).isEqualTo(HttpStatus.CREATED);
    assertThat(add(user, "look forward to", null).getStatusCode()).isEqualTo(HttpStatus.CREATED);
  }

  @Test
  void rejectsSentencesAndUnknownClips() {
    assertThat(add(user, "this is a whole sentence", null).getStatusCode())
        .isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(add(user, "hello, world", null).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(add(user, "word", 999_999L).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
  }

  @Test
  void usersOnlySeeAndDeleteTheirOwnWords() {
    long id = add(user, "gist", null).getBody().get("id").asLong();
    TestRestTemplate other = newUser();

    ResponseEntity<Void> otherDelete =
        other.exchange("/api/vocabulary/" + id, HttpMethod.DELETE, null, Void.class);
    ResponseEntity<Void> ownDelete =
        user.exchange("/api/vocabulary/" + id, HttpMethod.DELETE, null, Void.class);

    assertThat(other.getForObject("/api/vocabulary", JsonNode.class)).isEmpty();
    assertThat(otherDelete.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(ownDelete.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(user.getForObject("/api/vocabulary", JsonNode.class)).isEmpty();
  }

  @Test
  void flashcardsComeBackLaterWhenKnownAndStayWhenNot() {
    long known = add(user, "ubiquitous", null).getBody().get("id").asLong();
    long unknown = add(user, "cumbersome", null).getBody().get("id").asLong();

    assertThat(dueWords()).containsExactly("ubiquitous", "cumbersome");

    JsonNode reviewed =
        user.postForObject(
            "/api/vocabulary/" + known + "/review", Map.of("known", true), JsonNode.class);
    user.postForObject(
        "/api/vocabulary/" + unknown + "/review", Map.of("known", false), JsonNode.class);

    // La que sabía sube a la caja 2 y vuelve en 3 días; la otra, en la caja 1, vuelve mañana.
    assertThat(reviewed.get("box").asInt()).isEqualTo(2);
    assertThat(dueWords()).isEmpty();
    // La fecha del próximo repaso llega en la lista, para enseñar los próximos días.
    Instant nextReview = Instant.parse(reviewed.get("nextReviewAt").asText());
    assertThat(nextReview)
        .isBetween(Instant.now().plus(Duration.ofDays(2)), Instant.now().plus(Duration.ofDays(4)));
    assertThat(add(user, "new", null).getBody().get("nextReviewAt").isNull()).isTrue();

    // Repasarla otra vez antes de que toque no la sube más.
    JsonNode again =
        user.postForObject(
            "/api/vocabulary/" + known + "/review", Map.of("known", true), JsonNode.class);
    assertThat(again.get("box").asInt()).isEqualTo(2);
    // La misma fecha (la base de datos la guarda en microsegundos, no en nanosegundos).
    assertThat(
            Duration.between(nextReview, Instant.parse(again.get("nextReviewAt").asText())).abs())
        .isLessThan(Duration.ofMillis(1));
  }

  @Test
  void cannotReviewTheWordsOfAnotherUser() {
    long id = add(user, "ubiquitous", null).getBody().get("id").asLong();

    ResponseEntity<String> response =
        newUser()
            .postForEntity(
                "/api/vocabulary/" + id + "/review", Map.of("known", true), String.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
  }

  private java.util.List<String> dueWords() {
    return user.getForObject("/api/vocabulary/due", JsonNode.class).findValuesAsText("word");
  }
}
