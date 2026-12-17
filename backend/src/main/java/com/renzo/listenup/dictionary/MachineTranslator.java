package com.renzo.listenup.dictionary;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Traducción automática del inglés al español. Solo se usa cuando Wiktionary no tiene la palabra, y
 * para traducir una frase entera. Es una ayuda: si no hay traducción o el servicio no responde,
 * devuelve vacío y nunca un error.
 *
 * <p>Con {@code DEEPL_API_KEY} usa DeepL Free (mejor calidad, 500.000 caracteres al mes) y MyMemory
 * queda de respaldo. Sin clave, solo MyMemory: gratis y sin cuenta, con un límite al día que sube
 * si se le manda un email ({@code MYMEMORY_EMAIL}).
 */
@Component
public class MachineTranslator {

  private static final Logger log = LoggerFactory.getLogger(MachineTranslator.class);

  private static final int MAX_CACHED = 2_000;

  /** MyMemory responde con este aviso (y estado 200) cuando se acaba la cuota del día. */
  private static final String QUOTA_WARNING = "MYMEMORY WARNING";

  private final RestClient myMemory;
  private final String myMemoryEmail;
  private final RestClient deepl;
  private final String deeplKey;
  // shortcut: caché en memoria que se vacía entera al llenarse, como en TranslationService.
  private final Map<String, String> cache = new ConcurrentHashMap<>();

  public MachineTranslator(
      RestClient.Builder builder,
      @Value("${app.mymemory.base-url}") String myMemoryUrl,
      @Value("${app.mymemory.email:}") String myMemoryEmail,
      @Value("${app.deepl.base-url}") String deeplUrl,
      @Value("${app.deepl.api-key:}") String deeplKey) {
    builder.defaultHeader(HttpHeaders.USER_AGENT, WiktionaryPages.USER_AGENT);
    // El builder guarda la última baseUrl: cada build() se queda con la suya.
    this.myMemory = builder.baseUrl(myMemoryUrl).build();
    this.deepl = builder.baseUrl(deeplUrl).build();
    this.myMemoryEmail = myMemoryEmail.trim();
    this.deeplKey = deeplKey.trim();
  }

  /** El texto en español, o vacío si no hay traducción útil. */
  public Optional<String> toSpanish(String text) {
    String trimmed = text.trim();
    String key = trimmed.toLowerCase(Locale.ROOT);
    String cached = cache.get(key);
    if (cached != null) {
      return Optional.of(cached);
    }
    Optional<String> spanish =
        (deeplKey.isEmpty() ? Optional.<String>empty() : fromDeepl(trimmed))
            .or(() -> fromMyMemory(trimmed))
            // Sin traducir (devuelve lo mismo): mejor nada que un texto que confunda.
            .filter(translation -> !translation.equalsIgnoreCase(trimmed));
    spanish.ifPresent(translation -> {
      if (cache.size() >= MAX_CACHED) {
        cache.clear();
      }
      cache.put(key, translation);
    });
    return spanish;
  }

  private Optional<String> fromDeepl(String text) {
    try {
      JsonNode body =
          deepl
              .post()
              .uri("/v2/translate")
              .header(HttpHeaders.AUTHORIZATION, "DeepL-Auth-Key " + deeplKey)
              .contentType(MediaType.APPLICATION_JSON)
              .body(Map.of("text", List.of(text), "source_lang", "EN", "target_lang", "ES"))
              .retrieve()
              .body(JsonNode.class);
      String translation =
          body == null ? "" : body.path("translations").path(0).path("text").asText("").trim();
      return translation.isEmpty() ? Optional.empty() : Optional.of(translation);
    } catch (RestClientException exception) {
      // 403 clave mala, 456 sin caracteres este mes... Se prueba con MyMemory.
      log.warn("DeepL did not translate: {}", abbreviate(exception.getMessage()));
      return Optional.empty();
    }
  }

  private Optional<String> fromMyMemory(String text) {
    try {
      JsonNode body =
          myMemory
              .get()
              .uri(uri -> {
                uri.path("/get").queryParam("q", text).queryParam("langpair", "en|es");
                if (!myMemoryEmail.isEmpty()) {
                  uri.queryParam("de", myMemoryEmail);
                }
                return uri.build();
              })
              .retrieve()
              .body(JsonNode.class);
      if (body == null) {
        return Optional.empty();
      }
      String translation = body.path("responseData").path("translatedText").asText("").trim();
      if (body.path("responseStatus").asInt() != 200
          || translation.toUpperCase(Locale.ROOT).startsWith(QUOTA_WARNING)) {
        // En el log de Render se ve si es la cuota del día o otra cosa.
        log.warn(
            "MyMemory did not translate (status {}): {}",
            body.path("responseStatus").asText(),
            abbreviate(body.path("responseDetails").asText(translation)));
        return Optional.empty();
      }
      return translation.isEmpty() ? Optional.empty() : Optional.of(translation);
    } catch (RestClientException exception) {
      // Sin red o MyMemory caído: no se guarda en caché, así que se reintenta la próxima vez.
      log.warn("MyMemory did not answer: {}", abbreviate(exception.getMessage()));
      return Optional.empty();
    }
  }

  private static String abbreviate(String text) {
    return text == null || text.length() <= 160 ? text : text.substring(0, 160) + "…";
  }
}
