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

/**
 * Topes de la demo pública: invitados por hora en total, palabras por usuario, traducción solo de
 * frases de las escenas y Swagger apagado.
 */
@TestPropertySource(
    properties = {"app.rate-limit.guests-per-hour-total=3", "app.limits.words-per-user=2"})
class DemoLimitsIntegrationTest extends IntegrationTest {

  @Test
  void aGuestCanSaveOnlyAFewWords() {
    TestRestTemplate guest = withToken(guestToken());
    assertThat(addWord(guest, "alpha").getStatusCode()).isEqualTo(HttpStatus.CREATED);
    assertThat(addWord(guest, "beta").getStatusCode()).isEqualTo(HttpStatus.CREATED);

    ResponseEntity<JsonNode> third = addWord(guest, "gamma");

    assertThat(third.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
  }

  @Test
  void onlySentencesFromTheScenesAreTranslated() {
    ResponseEntity<JsonNode> response =
        rest.getForEntity(
            "/api/dictionary/translate?text=Translate my whole essay for free", JsonNode.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
  }

  @Test
  void theApiDocsAreOffByDefault() {
    assertThat(rest.getForEntity("/v3/api-docs", String.class).getStatusCode().is2xxSuccessful())
        .isFalse();
  }

  private static ResponseEntity<JsonNode> addWord(TestRestTemplate client, String word) {
    return client.postForEntity(
        "/api/vocabulary", Map.of("word", word, "translation", "algo"), JsonNode.class);
  }
}
