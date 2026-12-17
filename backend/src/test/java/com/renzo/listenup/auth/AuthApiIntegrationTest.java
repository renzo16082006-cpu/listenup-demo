package com.renzo.listenup.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

class AuthApiIntegrationTest extends IntegrationTest {

  private static String uniqueEmail() {
    return UUID.randomUUID() + "@listenup.test";
  }

  private ResponseEntity<JsonNode> registerResponse(String email, String password) {
    Map<String, String> request =
        Map.of("email", email, "password", password, "displayName", "  Ana  ");
    return rest.postForEntity("/api/auth/register", request, JsonNode.class);
  }

  private ResponseEntity<JsonNode> loginResponse(String email, String password) {
    return rest.postForEntity(
        "/api/auth/login", Map.of("email", email, "password", password), JsonNode.class);
  }

  /** "refresh_token=abc" a partir de la cabecera Set-Cookie, listo para la cabecera Cookie. */
  private static String refreshCookie(ResponseEntity<?> response) {
    return response.getHeaders().getFirst(HttpHeaders.SET_COOKIE).split(";")[0];
  }

  private ResponseEntity<JsonNode> post(String path, String cookie) {
    HttpHeaders headers = new HttpHeaders();
    if (cookie != null) {
      headers.add(HttpHeaders.COOKIE, cookie);
    }
    return rest.postForEntity(path, new HttpEntity<>(headers), JsonNode.class);
  }

  @Test
  void registerCreatesAUserAndStartsASession() {
    String email = uniqueEmail();

    ResponseEntity<JsonNode> response = registerResponse(email.toUpperCase(), USER_PASSWORD);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    JsonNode user = response.getBody().get("user");
    assertThat(user.get("email").asText()).isEqualTo(email);
    assertThat(user.get("displayName").asText()).isEqualTo("Ana");
    assertThat(user.get("role").asText()).isEqualTo("USER");
    assertThat(user.has("passwordHash")).isFalse();
    assertThat(response.getBody().get("accessToken").asText()).isNotBlank();
    assertThat(response.getHeaders().getFirst(HttpHeaders.SET_COOKIE))
        .startsWith("refresh_token=")
        .contains("HttpOnly", "SameSite=Strict", "Path=/api/auth", "Max-Age=604800");
  }

  @Test
  void anEmailCanOnlyBeRegisteredOnce() {
    String email = uniqueEmail();
    registerResponse(email, USER_PASSWORD);

    ResponseEntity<JsonNode> again = registerResponse(email.toUpperCase(), USER_PASSWORD);

    assertThat(again.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
  }

  @Test
  void registerValidatesEmailAndPassword() {
    ResponseEntity<JsonNode> response = registerResponse("not-an-email", "short");

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(response.getBody().get("errors").has("email")).isTrue();
    assertThat(response.getBody().get("errors").has("password")).isTrue();
    // Sin punto en el dominio tampoco vale ("ana@gmail" en vez de "ana@gmail.com").
    assertThat(registerResponse("ana@gmail", "long-enough-password").getStatusCode())
        .isEqualTo(HttpStatus.BAD_REQUEST);
  }

  @Test
  void theNameOnlyAcceptsLettersNumbersAndSimplePunctuation() {
    Map<String, String> html =
        Map.of(
            "email",
            uniqueEmail(),
            "password",
            "a-good-password",
            "displayName",
            "<script>alert(1)</script>");
    Map<String, String> accents =
        Map.of(
            "email", uniqueEmail(), "password", "a-good-password", "displayName", "José O'Neil-2");

    ResponseEntity<JsonNode> rejected =
        rest.postForEntity("/api/auth/register", html, JsonNode.class);

    assertThat(rejected.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(rejected.getBody().get("errors").has("displayName")).isTrue();
    assertThat(rest.postForEntity("/api/auth/register", accents, JsonNode.class).getStatusCode())
        .isEqualTo(HttpStatus.CREATED);
  }

  @Test
  void rejectsAPasswordLongerThanBcryptAllows() {
    // 40 caracteres, pero 80 bytes en UTF-8: pasa la validación y lo para el servicio.
    ResponseEntity<JsonNode> response = registerResponse(uniqueEmail(), "ñ".repeat(40));

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
  }

  @Test
  void loginAcceptsTheRightPasswordOnly() {
    String email = uniqueEmail();
    registerResponse(email, USER_PASSWORD);

    ResponseEntity<JsonNode> ok = loginResponse(email.toUpperCase(), USER_PASSWORD);
    ResponseEntity<JsonNode> wrongPassword = loginResponse(email, "wrong-password");
    ResponseEntity<JsonNode> unknownEmail = loginResponse(uniqueEmail(), USER_PASSWORD);

    assertThat(ok.getStatusCode()).isEqualTo(HttpStatus.OK);
    assertThat(wrongPassword.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    // Mismo mensaje en los dos casos: no se revela si el email existe.
    assertThat(wrongPassword.getBody().get("detail").asText()).isEqualTo("Wrong email or password");
    assertThat(unknownEmail.getBody().get("detail").asText()).isEqualTo("Wrong email or password");
  }

  @Test
  void theAdminAccountIsCreatedFromTheEnvironment() {
    JsonNode user = loginResponse(ADMIN_EMAIL, ADMIN_PASSWORD).getBody().get("user");

    assertThat(user.get("role").asText()).isEqualTo("ADMIN");
  }

  @Test
  void refreshRotatesTheToken() {
    String oldCookie = refreshCookie(registerResponse(uniqueEmail(), USER_PASSWORD));

    ResponseEntity<JsonNode> refreshed = post("/api/auth/refresh", oldCookie);
    ResponseEntity<JsonNode> reused = post("/api/auth/refresh", oldCookie);

    assertThat(refreshed.getStatusCode()).isEqualTo(HttpStatus.OK);
    assertThat(refreshed.getBody().get("accessToken").asText()).isNotBlank();
    assertThat(refreshCookie(refreshed)).isNotEqualTo(oldCookie);
    assertThat(reused.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void refreshWithoutACookieFails() {
    assertThat(post("/api/auth/refresh", null).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void logoutInvalidatesTheRefreshToken() {
    String cookie = refreshCookie(registerResponse(uniqueEmail(), USER_PASSWORD));

    ResponseEntity<JsonNode> logout = post("/api/auth/logout", cookie);

    assertThat(logout.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(logout.getHeaders().getFirst(HttpHeaders.SET_COOKIE)).contains("Max-Age=0");
    assertThat(post("/api/auth/refresh", cookie).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }
}
