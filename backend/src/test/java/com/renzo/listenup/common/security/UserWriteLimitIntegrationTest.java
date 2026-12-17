package com.renzo.listenup.common.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.TestPropertySource;

/** Cada usuario puede guardar pocas cosas por minuto; el límite es suyo y no afecta a los demás. */
@TestPropertySource(properties = "app.rate-limit.user-writes-per-minute=3")
class UserWriteLimitIntegrationTest extends IntegrationTest {

  private static ResponseEntity<JsonNode> addWord(TestRestTemplate client, String word) {
    return client.postForEntity(
        "/api/vocabulary", Map.of("word", word, "translation", "algo"), JsonNode.class);
  }

  @Test
  void theFourthWriteInAMinuteIsRefusedButOtherUsersCarryOn() {
    TestRestTemplate guest = withToken(guestToken());
    assertThat(addWord(guest, "alpha").getStatusCode()).isEqualTo(HttpStatus.CREATED);
    assertThat(addWord(guest, "beta").getStatusCode()).isEqualTo(HttpStatus.CREATED);
    assertThat(addWord(guest, "gamma").getStatusCode()).isEqualTo(HttpStatus.CREATED);

    ResponseEntity<JsonNode> fourth = addWord(guest, "delta");

    assertThat(fourth.getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
    assertThat(addWord(withToken(guestToken()), "alpha").getStatusCode())
        .isEqualTo(HttpStatus.CREATED);
  }

  @Test
  void readingIsNotCounted() {
    TestRestTemplate guest = withToken(guestToken());
    for (int i = 0; i < 5; i++) {
      assertThat(guest.getForEntity("/api/vocabulary", JsonNode.class).getStatusCode())
          .isEqualTo(HttpStatus.OK);
    }
    assertThat(addWord(guest, "alpha").getStatusCode()).isEqualTo(HttpStatus.CREATED);
  }
}
