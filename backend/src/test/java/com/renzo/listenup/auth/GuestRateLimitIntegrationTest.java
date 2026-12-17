package com.renzo.listenup.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.TestPropertySource;

/** Cada IP solo puede crear unos pocos invitados por hora; el login normal no se ve afectado. */
@TestPropertySource(properties = "app.rate-limit.guests-per-hour=2")
class GuestRateLimitIntegrationTest extends IntegrationTest {

  @Test
  void theThirdGuestFromTheSameAddressInAnHourIsRefused() {
    assertThat(createGuest().getStatusCode()).isEqualTo(HttpStatus.CREATED);
    assertThat(createGuest().getStatusCode()).isEqualTo(HttpStatus.CREATED);

    ResponseEntity<JsonNode> third = createGuest();

    assertThat(third.getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
    assertThat(third.getBody().get("detail").asText()).contains("guest");
    assertThat(login(ADMIN_EMAIL, ADMIN_PASSWORD)).isNotBlank();
  }

  private ResponseEntity<JsonNode> createGuest() {
    return rest.postForEntity("/api/auth/guest", null, JsonNode.class);
  }
}
