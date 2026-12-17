package com.renzo.listenup.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import com.renzo.listenup.user.GuestCleanup;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;

/** Entrar como invitado: un clic, rol USER, el mismo JWT de siempre y borrado a las 24 horas. */
class GuestApiIntegrationTest extends IntegrationTest {

  @Autowired private GuestCleanup cleanup;
  @Autowired private JdbcTemplate jdbc;

  @Test
  void aGuestGetsInWithOneClickAsANormalUser() {
    ResponseEntity<JsonNode> response = rest.postForEntity("/api/auth/guest", null, JsonNode.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    JsonNode user = response.getBody().get("user");
    assertThat(user.get("role").asText()).isEqualTo("USER");
    assertThat(user.get("guest").asBoolean()).isTrue();
    assertThat(user.get("displayName").asText()).isEqualTo("Guest");
    assertThat(response.getHeaders().getFirst(HttpHeaders.SET_COOKIE)).contains("refresh_token=");

    TestRestTemplate guest = withToken(response.getBody().get("accessToken").asText());
    assertThat(guest.getForEntity("/api/progress/me", JsonNode.class).getStatusCode())
        .isEqualTo(HttpStatus.OK);
    assertThat(guest.getForEntity("/api/vocabulary", JsonNode.class).getStatusCode())
        .isEqualTo(HttpStatus.OK);
  }

  @Test
  void aGuestCanNotOpenTheAdminPanel() {
    TestRestTemplate guest = withToken(guestToken());

    assertThat(guest.getForEntity("/api/admin/clips", String.class).getStatusCode())
        .isEqualTo(HttpStatus.FORBIDDEN);
  }

  @Test
  void eachClickIsANewGuest() {
    assertThat(idOf(newGuest())).isNotEqualTo(idOf(newGuest()));
  }

  @Test
  void anExpiredGuestIsDeletedWithEverythingItSavedAndANewOneStays() {
    long clipId = createClip("This is a test sentence.");
    JsonNode old = newGuest();
    check(withToken(old.get("accessToken").asText()), clipId, "This is a test sentence.");
    UUID oldGuest = idOf(old);
    UUID newGuest = idOf(newGuest());
    jdbc.update("UPDATE users SET created_at = now() - interval '25 hours' WHERE id = ?", oldGuest);
    assertThat(countAttempts(oldGuest)).isEqualTo(1);

    int deleted = cleanup.deleteExpiredGuests();

    assertThat(deleted).isGreaterThanOrEqualTo(1);
    assertThat(userExists(oldGuest)).isFalse();
    assertThat(countAttempts(oldGuest)).isZero();
    assertThat(userExists(newGuest)).isTrue();
    // El ADMIN y las cuentas normales nunca se tocan, aunque sean antiguas.
    assertThat(
            jdbc.queryForObject(
                "SELECT count(*) FROM users WHERE email = ?", Integer.class, ADMIN_EMAIL))
        .isEqualTo(1);
  }

  private JsonNode newGuest() {
    return rest.postForObject("/api/auth/guest", null, JsonNode.class);
  }

  private static UUID idOf(JsonNode session) {
    return UUID.fromString(session.get("user").get("id").asText());
  }

  private boolean userExists(UUID id) {
    return jdbc.queryForObject("SELECT count(*) FROM users WHERE id = ?", Integer.class, id) > 0;
  }

  private int countAttempts(UUID userId) {
    return jdbc.queryForObject(
        "SELECT count(*) FROM attempts WHERE user_id = ?", Integer.class, userId);
  }
}
