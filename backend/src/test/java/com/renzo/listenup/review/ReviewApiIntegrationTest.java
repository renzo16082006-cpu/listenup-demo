package com.renzo.listenup.review;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import com.renzo.listenup.clip.ClipRepository;
import java.sql.Timestamp;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;

class ReviewApiIntegrationTest extends IntegrationTest {

  private static final String TRANSCRIPT = "See you tomorrow.";

  @Autowired private ClipRepository clips;
  @Autowired private JdbcTemplate jdbc;

  private long clip;
  private TestRestTemplate user;

  @BeforeEach
  void setUp() {
    clips.deleteAll();
    clip = createClip(TRANSCRIPT);
    user = newUser();
  }

  private JsonNode today() {
    return user.getForObject("/api/review/today", JsonNode.class);
  }

  /** Simula que ha pasado el tiempo: el repaso del clip vence ahora. */
  private void makeDue() {
    jdbc.update(
        "UPDATE review_items SET next_review_at = ? WHERE clip_id = ?",
        Timestamp.from(Instant.now().minusSeconds(60)),
        clip);
  }

  private Integer box() {
    return jdbc.queryForObject(
        "SELECT box FROM review_items WHERE clip_id = ?", Integer.class, clip);
  }

  @Test
  void reviewRequiresSignIn() {
    assertThat(rest.getForEntity("/api/review/today", String.class).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void passedClipsNeverEnterTheReview() {
    check(user, clip, TRANSCRIPT);

    assertThat(jdbc.queryForObject("SELECT count(*) FROM review_items", Integer.class)).isZero();
  }

  @Test
  void aFailedClipComesBackTheNextDay() {
    check(user, clip, "see you later");

    assertThat(box()).isEqualTo(1);
    assertThat(today()).isEmpty();

    makeDue();
    JsonNode due = today();
    assertThat(due).hasSize(1);
    assertThat(due.get(0).get("id").asLong()).isEqualTo(clip);
    assertThat(due.get(0).has("transcript")).isFalse();
  }

  @Test
  void revealingTheAnswerAlsoSendsTheClipToReview() {
    user.postForObject("/api/clips/" + clip + "/reveal", null, JsonNode.class);

    assertThat(box()).isEqualTo(1);
  }

  @Test
  void passingADueReviewMovesTheClipUp() {
    check(user, clip, "see you later");
    makeDue();

    check(user, clip, TRANSCRIPT);

    assertThat(box()).isEqualTo(2);
    assertThat(today()).isEmpty();
  }

  @Test
  void passingBeforeTheReviewDateChangesNothing() {
    check(user, clip, "see you later");

    check(user, clip, TRANSCRIPT);

    assertThat(box()).isEqualTo(1);
  }

  @Test
  void eachUserHasTheirOwnReview() {
    check(user, clip, "see you later");
    makeDue();

    assertThat(newUser().getForObject("/api/review/today", JsonNode.class)).isEmpty();
  }
}
