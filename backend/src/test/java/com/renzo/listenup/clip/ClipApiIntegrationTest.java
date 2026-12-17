package com.renzo.listenup.clip;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

class ClipApiIntegrationTest extends IntegrationTest {

  private static final String TRANSCRIPT = "I'm going to tell you a secret.";

  @Autowired private ClipRepository clips;

  private long everydayPhrases;
  private long tedTalks;

  @BeforeEach
  void setUp() {
    clips.deleteAll();
    JsonNode collections = rest.getForObject("/api/collections", JsonNode.class);
    everydayPhrases = collections.get(0).get("id").asLong();
    tedTalks = collections.get(1).get("id").asLong();
  }

  private Map<String, Object> clipRequest() {
    Map<String, Object> request = new HashMap<>();
    request.put("collectionId", everydayPhrases);
    request.put("youtubeUrl", "https://www.youtube.com/watch?v=TESTVIDEO01&t=12s");
    request.put("startSeconds", 12.5);
    request.put("endSeconds", 17);
    request.put("transcript", TRANSCRIPT);
    request.put("level", "B1");
    request.put("accent", "US");
    request.put("sourceName", "Test channel");
    request.put("sourceUrl", "https://www.youtube.com/watch?v=TESTVIDEO01");
    request.put("demo", false);
    request.put("hints", List.of("secret", "tell"));
    return request;
  }

  private Map<String, Object> clipRequest(String field, Object value) {
    Map<String, Object> request = clipRequest();
    request.put(field, value);
    return request;
  }

  private ResponseEntity<JsonNode> create(Map<String, Object> request) {
    return admin().postForEntity("/api/admin/clips", request, JsonNode.class);
  }

  private long createAndGetId(Map<String, Object> request) {
    ResponseEntity<JsonNode> response = create(request);
    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    return response.getBody().get("id").asLong();
  }

  @Test
  void listsTheSeededCollectionsInOrder() {
    JsonNode collections = rest.getForObject("/api/collections", JsonNode.class);

    assertThat(collections.findValuesAsText("name"))
        .containsExactly("Everyday phrases", "TED talks");
  }

  @Test
  void adminCreatesAClipFromAYouTubeUrl() {
    JsonNode created = create(clipRequest()).getBody();

    assertThat(created.get("youtubeVideoId").asText()).isEqualTo("TESTVIDEO01");
    assertThat(created.get("transcript").asText()).isEqualTo(TRANSCRIPT);
    assertThat(created.get("collectionName").asText()).isEqualTo("Everyday phrases");
    assertThat(created.get("hints")).extracting(JsonNode::asText).containsExactly("secret", "tell");
  }

  @Test
  void publicEndpointsNeverExposeTheTranscript() {
    long id = createAndGetId(clipRequest("demo", true));

    String single = rest.getForObject("/api/clips/" + id, String.class);
    String list = rest.getForObject("/api/clips", String.class);
    String demo = rest.getForObject("/api/clips/demo", String.class);

    assertThat(single).contains("TESTVIDEO01").doesNotContain("transcript", "secret.");
    assertThat(list).contains("TESTVIDEO01").doesNotContain("transcript", "secret.");
    assertThat(demo).contains("TESTVIDEO01").doesNotContain("transcript", "secret.");
  }

  @Test
  void filtersClipsByCollectionLevelAndAccent() {
    long first = createAndGetId(clipRequest());
    Map<String, Object> other = clipRequest("collectionId", tedTalks);
    other.put("level", "C1");
    other.put("accent", "UK");
    long second = createAndGetId(other);

    assertThat(idsOf("/api/clips")).containsExactly(first, second);
    assertThat(idsOf("/api/clips?collection=" + tedTalks)).containsExactly(second);
    assertThat(idsOf("/api/clips?level=B1")).containsExactly(first);
    assertThat(idsOf("/api/clips?accent=UK")).containsExactly(second);
    assertThat(idsOf("/api/clips?level=B1&accent=UK")).isEmpty();
  }

  @Test
  void pageSizeCanBeChosenUpToAHundred() {
    long first = createAndGetId(clipRequest());
    long second = createAndGetId(clipRequest());

    assertThat(idsOf("/api/clips?size=1")).containsExactly(first);
    assertThat(idsOf("/api/clips?size=1&page=1")).containsExactly(second);
    assertThat(idsOf("/api/clips?size=100")).containsExactly(first, second);
    assertThat(rest.getForEntity("/api/clips?size=101", String.class).getStatusCode())
        .isEqualTo(HttpStatus.BAD_REQUEST);
  }

  private List<Long> idsOf(String url) {
    JsonNode page = rest.getForObject(url, JsonNode.class);
    return page.get("items").findValues("id").stream().map(JsonNode::asLong).toList();
  }

  @Test
  void returnsAtMostThreeDemoClips() {
    for (int i = 0; i < 4; i++) {
      createAndGetId(clipRequest("demo", true));
    }
    createAndGetId(clipRequest("demo", false));

    JsonNode demo = rest.getForObject("/api/clips/demo", JsonNode.class);

    assertThat(demo).hasSize(3);
  }

  @Test
  void aClipCanHaveATitle() {
    long withTitle = createAndGetId(clipRequest("title", "  The New Sofa · scene 2 "));
    long blankTitle = createAndGetId(clipRequest("title", " "));

    assertThat(rest.getForObject("/api/clips/" + withTitle, JsonNode.class).get("title").asText())
        .isEqualTo("The New Sofa · scene 2");
    assertThat(rest.getForObject("/api/clips/" + blankTitle, JsonNode.class).get("title").isNull())
        .isTrue();
  }

  @Test
  void adminUpdatesAClip() {
    long id = createAndGetId(clipRequest());
    Map<String, Object> changes = clipRequest("transcript", "A new sentence.");
    changes.put("hints", List.of("new"));

    ResponseEntity<JsonNode> response =
        admin()
            .exchange(
                "/api/admin/clips/" + id,
                HttpMethod.PUT,
                new HttpEntity<>(changes),
                JsonNode.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
    JsonNode saved = admin().getForObject("/api/admin/clips/" + id, JsonNode.class);
    assertThat(saved.get("transcript").asText()).isEqualTo("A new sentence.");
    assertThat(saved.get("hints")).extracting(JsonNode::asText).containsExactly("new");
  }

  @Test
  void adminDeletesAClip() {
    long id = createAndGetId(clipRequest());

    admin().delete("/api/admin/clips/" + id);

    ResponseEntity<JsonNode> response = rest.getForEntity("/api/clips/" + id, JsonNode.class);
    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(response.getBody().get("detail").asText()).isEqualTo("Clip not found");
  }

  @Test
  void rejectsAClipLongerThanTwentySeconds() {
    ResponseEntity<JsonNode> response = create(clipRequest("endSeconds", 40));

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(response.getBody().get("errors").has("durationValid")).isTrue();
  }

  @Test
  void rejectsALinkThatIsNotAYouTubeVideo() {
    ResponseEntity<JsonNode> response =
        create(clipRequest("youtubeUrl", "https://vimeo.com/12345"));

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(response.getBody().get("errors").has("youtubeUrlValid")).isTrue();
  }

  @Test
  void aClipWithoutVideoIsAVoiceSceneThatCarriesTheTextOfEachLine() {
    Map<String, Object> request = clipRequest("youtubeUrl", "");
    request.put("sourceUrl", "");
    request.put(
        "lines",
        List.of(
            Map.of("startSeconds", 12.5, "text", "I'm going to tell you"),
            Map.of("startSeconds", 14, "text", "a secret.")));
    long id = createAndGetId(request);

    JsonNode publicClip = rest.getForObject("/api/clips/" + id, JsonNode.class);

    assertThat(publicClip.get("youtubeVideoId").isNull()).isTrue();
    assertThat(publicClip.get("lines").findValuesAsText("spoken"))
        .containsExactly("I'm going to tell you", "a secret.");
  }

  @Test
  void aClipWithAVideoNeverCarriesItsTextAndStillNeedsASourceLink() {
    long id = createAndGetId(clipRequest());
    ResponseEntity<JsonNode> withoutSource = create(clipRequest("sourceUrl", ""));

    assertThat(
            rest.getForObject("/api/clips/" + id, JsonNode.class).get("lines").get(0).has("spoken"))
        .isFalse();
    assertThat(withoutSource.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(withoutSource.getBody().get("errors").has("sourceUrlValid")).isTrue();
  }

  @Test
  void rejectsATranscriptLongerThanThreeHundredCharacters() {
    ResponseEntity<JsonNode> response = create(clipRequest("transcript", "a".repeat(301)));

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(response.getBody().get("errors").has("transcript")).isTrue();
  }

  @Test
  void rejectsAClipForACollectionThatDoesNotExist() {
    ResponseEntity<JsonNode> response = create(clipRequest("collectionId", 999_999));

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
  }

  @Test
  void adminEndpointsRequireTheAdminRole() {
    ResponseEntity<String> anonymous = rest.getForEntity("/api/admin/clips", String.class);
    ResponseEntity<String> forgedToken =
        withToken("not-a-real-token").getForEntity("/api/admin/clips", String.class);
    ResponseEntity<String> normalUser = newUser().getForEntity("/api/admin/clips", String.class);

    assertThat(anonymous.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    assertThat(forgedToken.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    assertThat(normalUser.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
  }

  @Test
  void adminManagesCollections() {
    Map<String, Object> request =
        Map.of("name", "Songs", "description", "Lines from songs.", "sortOrder", 9);

    JsonNode created = admin().postForObject("/api/admin/collections", request, JsonNode.class);
    long id = created.get("id").asLong();
    ResponseEntity<JsonNode> duplicate =
        admin().postForEntity("/api/admin/collections", request, JsonNode.class);
    admin().delete("/api/admin/collections/" + id);

    assertThat(created.get("name").asText()).isEqualTo("Songs");
    assertThat(duplicate.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    assertThat(rest.getForObject("/api/collections", JsonNode.class)).hasSize(2);
  }

  @Test
  void refusesToDeleteACollectionThatStillHasClips() {
    createAndGetId(clipRequest());

    ResponseEntity<JsonNode> response =
        admin()
            .exchange(
                "/api/admin/collections/" + everydayPhrases,
                HttpMethod.DELETE,
                HttpEntity.EMPTY,
                JsonNode.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
  }

  @Test
  void aClipWithLinesPausesAfterEachOneAndJoinsThemAsTranscript() {
    List<Map<String, Object>> lines =
        List.of(
            Map.of("startSeconds", 12.5, "text", "I'm going to tell you"),
            Map.of("startSeconds", 14, "text", "a secret."));
    long id = createAndGetId(clipRequest("lines", lines));

    JsonNode publicClip = rest.getForObject("/api/clips/" + id, JsonNode.class);
    JsonNode adminClip = admin().getForObject("/api/admin/clips/" + id, JsonNode.class);

    JsonNode first = publicClip.get("lines").get(0);
    JsonNode second = publicClip.get("lines").get(1);
    assertThat(first.get("startSeconds").asDouble()).isEqualTo(12.5);
    assertThat(first.get("endSeconds").asDouble()).isEqualTo(14);
    assertThat(second.get("endSeconds").asDouble()).isEqualTo(17);
    assertThat(first.get("exactEnd").asBoolean()).isFalse();
    assertThat(second.get("blanks").findValuesAsText("mask")).containsExactly("_", "______.");
    assertThat(publicClip.toString()).doesNotContain("secret.", "going to");
    assertThat(adminClip.get("transcript").asText()).isEqualTo("I'm going to tell you a secret.");
    assertThat(adminClip.get("lines").get(1).get("text").asText()).isEqualTo("a secret.");
  }

  @Test
  void aLineWithItsOwnEndStopsExactlyThere() {
    List<Map<String, Object>> lines =
        List.of(
            Map.of("startSeconds", 12.5, "endSeconds", 14.3, "text", "I'm going to tell you"),
            Map.of("startSeconds", 14, "text", "a secret."));
    long id = createAndGetId(clipRequest("lines", lines));

    JsonNode publicLines = rest.getForObject("/api/clips/" + id, JsonNode.class).get("lines");
    JsonNode adminLines =
        admin().getForObject("/api/admin/clips/" + id, JsonNode.class).get("lines");

    assertThat(publicLines.get(0).get("endSeconds").asDouble()).isEqualTo(14.3);
    assertThat(publicLines.get(0).get("exactEnd").asBoolean()).isTrue();
    assertThat(publicLines.get(1).get("endSeconds").asDouble()).isEqualTo(17);
    assertThat(publicLines.get(1).get("exactEnd").asBoolean()).isFalse();
    assertThat(adminLines.get(0).get("endSeconds").asDouble()).isEqualTo(14.3);
    assertThat(adminLines.get(1).get("endSeconds").isNull()).isTrue();
  }

  @Test
  void rejectsALineEndBeforeItsStartOrAfterTheClip() {
    List<Map<String, Object>> endBeforeStart =
        List.of(Map.of("startSeconds", 12.5, "endSeconds", 12.5, "text", "one"));
    List<Map<String, Object>> endAfterClip =
        List.of(Map.of("startSeconds", 12.5, "endSeconds", 17.1, "text", "one"));

    for (List<Map<String, Object>> lines : List.of(endBeforeStart, endAfterClip)) {
      ResponseEntity<JsonNode> response = create(clipRequest("lines", lines));
      assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
      assertThat(response.getBody().get("errors").has("linesValid")).isTrue();
    }
  }

  @Test
  void aClipWithoutLinesIsOneLine() {
    long id = createAndGetId(clipRequest());

    JsonNode lines = rest.getForObject("/api/clips/" + id, JsonNode.class).get("lines");

    assertThat(lines).hasSize(1);
    assertThat(lines.get(0).get("blanks")).hasSize(7);
  }

  @Test
  void rejectsLinesOutOfOrderOrOutsideTheClip() {
    List<Map<String, Object>> unordered =
        List.of(
            Map.of("startSeconds", 12.5, "text", "one"),
            Map.of("startSeconds", 12.5, "text", "two"));
    List<Map<String, Object>> lateStart = List.of(Map.of("startSeconds", 13, "text", "one"));
    List<Map<String, Object>> afterEnd =
        List.of(
            Map.of("startSeconds", 12.5, "text", "one"), Map.of("startSeconds", 17, "text", "two"));

    for (List<Map<String, Object>> lines : List.of(unordered, lateStart, afterEnd)) {
      ResponseEntity<JsonNode> response = create(clipRequest("lines", lines));
      assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
      assertThat(response.getBody().get("errors").has("linesValid")).isTrue();
    }
  }

  @Test
  void theAdminCanMarkTimingsAsReviewedAndFilterThePendingOnes() {
    long pending = createAndGetId(clipRequest());
    long reviewed = createAndGetId(clipRequest("timingReviewed", true));

    JsonNode onlyPending =
        admin().getForObject("/api/admin/clips?timingReviewed=false", JsonNode.class);
    JsonNode onlyReviewed =
        admin().getForObject("/api/admin/clips?timingReviewed=true", JsonNode.class);

    assertThat(onlyPending.get("items").findValuesAsText("id"))
        .containsExactly(String.valueOf(pending));
    assertThat(onlyReviewed.get("items").findValuesAsText("id"))
        .containsExactly(String.valueOf(reviewed));
    assertThat(onlyReviewed.get("items").get(0).get("timingReviewed").asBoolean()).isTrue();
  }
}
