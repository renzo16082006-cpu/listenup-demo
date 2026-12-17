package com.renzo.listenup.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.TestPropertySource;

/**
 * Con REGISTRATION_ENABLED=false nadie puede crear cuentas, pero las que ya hay siguen entrando.
 */
@TestPropertySource(properties = "app.registration-enabled=false")
class ClosedRegistrationIntegrationTest extends IntegrationTest {

  @Test
  void nobodyCanSignUpWhenRegistrationIsClosed() {
    Map<String, String> request =
        Map.of("email", "stranger@listenup.test", "password", USER_PASSWORD, "displayName", "Ana");

    ResponseEntity<JsonNode> response =
        rest.postForEntity("/api/auth/register", request, JsonNode.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
    assertThat(response.getBody().get("detail").asText()).contains("closed");
  }

  @Test
  void theAdminCanStillSignIn() {
    ResponseEntity<JsonNode> response =
        rest.postForEntity(
            "/api/auth/login",
            Map.of("email", ADMIN_EMAIL, "password", ADMIN_PASSWORD),
            JsonNode.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
  }
}
