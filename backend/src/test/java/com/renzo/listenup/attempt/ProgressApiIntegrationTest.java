package com.renzo.listenup.attempt;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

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

class ProgressApiIntegrationTest extends IntegrationTest {

  private static final String TRANSCRIPT = "Nice to meet you.";

  @Autowired private ClipRepository clips;

  private long firstCollection;
  private long secondCollection;
  private long firstClip;
  private long secondClip;
  private long otherCollectionClip;
  private TestRestTemplate user;

  @BeforeEach
  void createClips() {
    clips.deleteAll();
    JsonNode collections = rest.getForObject("/api/collections", JsonNode.class);
    firstCollection = collections.get(0).get("id").asLong();
    secondCollection = collections.get(1).get("id").asLong();
    firstClip = createClip(firstCollection);
    secondClip = createClip(firstCollection);
    otherCollectionClip = createClip(secondCollection);
    user = newUser();
  }

  private long createClip(long collectionId) {
    return createClip(collectionId, "A1");
  }

  private long createClip(long collectionId, String level) {
    Map<String, Object> request = new HashMap<>();
    request.put("collectionId", collectionId);
    request.put("youtubeUrl", "TESTVIDEO01");
    request.put("startSeconds", 10);
    request.put("endSeconds", 15);
    request.put("transcript", TRANSCRIPT);
    request.put("level", level);
    request.put("accent", "UK");
    request.put("sourceName", "Test channel");
    request.put("sourceUrl", "https://www.youtube.com/watch?v=TESTVIDEO01");
    request.put("demo", true);
    request.put("hints", List.of());
    return admin().postForObject("/api/admin/clips", request, JsonNode.class).get("id").asLong();
  }

  private JsonNode progress() {
    return user.getForObject("/api/progress/me", JsonNode.class);
  }

  @Test
  void progressAndNextClipRequireSignIn() {
    assertThat(rest.getForEntity("/api/progress/me", String.class).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
    assertThat(rest.getForEntity("/api/clips/next", String.class).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void aNewUserHasNoProgress() {
    JsonNode progress = progress();

    assertThat(progress.get("attempts").asLong()).isZero();
    assertThat(progress.get("averageAccuracy").asDouble()).isZero();
    assertThat(progress.get("recent")).isEmpty();
  }

  @Test
  void checksAndRevealsOfASignedInUserAreSaved() {
    check(user, firstClip, "nice to see you");
    check(user, firstClip, "nice to meet you");
    user.postForObject("/api/clips/" + secondClip + "/reveal", null, JsonNode.class);

    JsonNode progress = progress();

    assertThat(progress.get("attempts").asLong()).isEqualTo(3);
    assertThat(progress.get("passedAttempts").asLong()).isEqualTo(1);
    assertThat(progress.get("clipsCompleted").asLong()).isEqualTo(1);
    assertThat(progress.get("averageAccuracy").asDouble()).isCloseTo((0.75 + 1) / 3, within(1e-9));
    JsonNode newest = progress.get("recent").get(0);
    assertThat(newest.get("clipId").asLong()).isEqualTo(secondClip);
    assertThat(newest.get("answerShown").asBoolean()).isTrue();
    assertThat(newest.get("passed").asBoolean()).isFalse();
  }

  @Test
  void guestAttemptsAndOtherUsersAttemptsAreNotCounted() {
    check(rest, firstClip, "nice to meet you");
    check(newUser(), firstClip, "nice to meet you");

    assertThat(progress().get("attempts").asLong()).isZero();
  }

  @Test
  void nextClipSkipsTheClipsAlreadyPassed() {
    assertThat(next(null).getBody().get("id").asLong()).isEqualTo(firstClip);

    check(user, firstClip, "nice to see you");
    assertThat(next(null).getBody().get("id").asLong()).isEqualTo(firstClip);

    check(user, firstClip, "nice to meet you");
    assertThat(next(null).getBody().get("id").asLong()).isEqualTo(secondClip);
    assertThat(next(secondCollection).getBody().get("id").asLong()).isEqualTo(otherCollectionClip);
    assertThat(next(null).getBody().has("transcript")).isFalse();
  }

  @Test
  void continuePracticingStartsWithTheEasiestSceneNotPassed() {
    // Una escena B1 dada de alta antes que una A1 de otra serie: sin serie, primero la fácil.
    clips.deleteAll();
    long harder = createClip(firstCollection, "B1");
    long easier = createClip(secondCollection, "A1");

    assertThat(next(null).getBody().get("id").asLong()).isEqualTo(easier);
    check(user, easier, "nice to meet you");
    assertThat(next(null).getBody().get("id").asLong()).isEqualTo(harder);
  }

  @Test
  void nextClipIsEmptyWhenEverythingIsPassed() {
    check(user, firstClip, "nice to meet you");
    check(user, secondClip, "nice to meet you");

    assertThat(next(firstCollection).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
  }

  private ResponseEntity<JsonNode> next(Long collection) {
    String query = collection == null ? "" : "?collection=" + collection;
    return user.getForEntity("/api/clips/next" + query, JsonNode.class);
  }
}
