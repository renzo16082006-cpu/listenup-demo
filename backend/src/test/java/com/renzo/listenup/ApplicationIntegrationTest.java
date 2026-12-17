package com.renzo.listenup;

import static org.assertj.core.api.Assertions.assertThat;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

class ApplicationIntegrationTest extends IntegrationTest {

  @Autowired private Flyway flyway;

  @Test
  void healthEndpointIsPublicAndReportsUp() {
    ResponseEntity<String> response = rest.getForEntity("/api/health", String.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
    assertThat(response.getBody()).contains("\"status\":\"UP\"");
  }

  @Test
  void flywayAppliesAllMigrations() {
    assertThat(flyway.info().applied()).isNotEmpty();
    assertThat(flyway.info().pending()).isEmpty();
  }

  @Test
  void unknownEndpointsAreDeniedByDefault() {
    ResponseEntity<String> anonymous = rest.getForEntity("/api/anything", String.class);
    ResponseEntity<String> asAdmin = admin().getForEntity("/api/anything", String.class);

    // 401 = "no sé quién eres"; 403 = "sé quién eres, pero no puedes". Ni el ADMIN entra.
    assertThat(anonymous.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    assertThat(asAdmin.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
  }
}
