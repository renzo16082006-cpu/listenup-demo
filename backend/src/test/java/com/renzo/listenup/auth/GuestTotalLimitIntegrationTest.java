package com.renzo.listenup.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.TestPropertySource;

/** Además del límite por IP, hay un tope de invitados por hora para toda la demo. */
@TestPropertySource(
    properties = {"app.rate-limit.guests-per-hour=10", "app.rate-limit.guests-per-hour-total=2"})
class GuestTotalLimitIntegrationTest extends IntegrationTest {

  @Test
  void afterTheTotalLimitNoMoreGuestsAreCreated() {
    assertThat(createGuest().getStatusCode()).isEqualTo(HttpStatus.CREATED);
    assertThat(createGuest().getStatusCode()).isEqualTo(HttpStatus.CREATED);

    ResponseEntity<JsonNode> third = createGuest();

    assertThat(third.getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
    assertThat(third.getBody().get("detail").asText()).contains("busy");
    assertThat(login(ADMIN_EMAIL, ADMIN_PASSWORD)).isNotBlank();
  }

  private ResponseEntity<JsonNode> createGuest() {
    return rest.postForEntity("/api/auth/guest", null, JsonNode.class);
  }
}
