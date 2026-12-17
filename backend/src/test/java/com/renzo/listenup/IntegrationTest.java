package com.renzo.listenup;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpHeaders;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * Base de los tests de integración: arranca la aplicación completa contra un PostgreSQL real dentro
 * de un contenedor (Testcontainers), igual que en producción, en vez de una base de datos en
 * memoria.
 *
 * <p>El contenedor es estático y se arranca una sola vez; todas las clases de test lo comparten, y
 * Spring reutiliza también el contexto. Así añadir más tests de integración casi no cuesta tiempo.
 */
@SpringBootTest(
    webEnvironment = WebEnvironment.RANDOM_PORT,
    properties = {
      "app.admin.email=" + IntegrationTest.ADMIN_EMAIL,
      "app.admin.password=" + IntegrationTest.ADMIN_PASSWORD,
      "app.jwt.secret=integration-test-secret-with-at-least-32-bytes",
      // Los tests inician sesión muchas veces; el límite se prueba aparte
      // (FixedWindowRateLimiterTest).
      "app.rate-limit.auth-requests-per-minute=100000",
      "app.rate-limit.guests-per-hour=100000",
      // La demo tiene el registro cerrado; los tests registran usuarios y lo prueban aparte
      // (ClosedRegistrationIntegrationTest).
      "app.registration-enabled=true"
    })
public abstract class IntegrationTest {

  protected static final String ADMIN_EMAIL = "admin@listenup.test";
  protected static final String ADMIN_PASSWORD = "integration-test-password";
  protected static final String USER_PASSWORD = "user-password-123";

  @ServiceConnection
  static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

  static {
    POSTGRES.start();
  }

  @Autowired protected TestRestTemplate rest;

  /** Cliente HTTP que se identifica como ADMIN. */
  protected TestRestTemplate admin() {
    return withToken(login(ADMIN_EMAIL, ADMIN_PASSWORD));
  }

  /** Cliente HTTP de un usuario normal recién registrado (cada llamada crea uno distinto). */
  protected TestRestTemplate newUser() {
    return withToken(register(UUID.randomUUID() + "@listenup.test"));
  }

  /** Access token de un invitado nuevo (cada llamada crea uno distinto). */
  protected String guestToken() {
    return rest.postForObject("/api/auth/guest", null, JsonNode.class).get("accessToken").asText();
  }

  protected String register(String email) {
    Map<String, String> request =
        Map.of("email", email, "password", USER_PASSWORD, "displayName", "Test user");
    return rest.postForObject("/api/auth/register", request, JsonNode.class)
        .get("accessToken")
        .asText();
  }

  protected String login(String email, String password) {
    return rest.postForObject(
            "/api/auth/login", Map.of("email", email, "password", password), JsonNode.class)
        .get("accessToken")
        .asText();
  }

  /** Crea un clip de demo en la primera colección y devuelve su id. */
  protected long createClip(String transcript) {
    long collectionId =
        rest.getForObject("/api/collections", JsonNode.class).get(0).get("id").asLong();
    Map<String, Object> request = new HashMap<>();
    request.put("collectionId", collectionId);
    request.put("youtubeUrl", "TESTVIDEO01");
    request.put("startSeconds", 10);
    request.put("endSeconds", 15);
    request.put("transcript", transcript);
    request.put("level", "B1");
    request.put("accent", "US");
    request.put("sourceName", "Test channel");
    request.put("sourceUrl", "https://www.youtube.com/watch?v=TESTVIDEO01");
    request.put("demo", true);
    request.put("hints", List.of());
    return admin().postForObject("/api/admin/clips", request, JsonNode.class).get("id").asLong();
  }

  /** Envía una respuesta a un clip y devuelve la corrección. */
  protected JsonNode check(TestRestTemplate client, long clipId, String answer) {
    Map<String, Object> request = Map.of("answer", answer, "hintsUsed", 0, "replays", 0);
    return client.postForObject("/api/clips/" + clipId + "/check", request, JsonNode.class);
  }

  protected TestRestTemplate withToken(String accessToken) {
    return new TestRestTemplate(
        new RestTemplateBuilder()
            .rootUri(rest.getRootUri())
            .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken));
  }
}
