package com.renzo.listenup.dictionary;

import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Texto (wikitext) de las páginas de Wiktionary en inglés. Lo usan la pronunciación y la traducción
 * al español, que leen plantillas distintas de la misma página.
 */
@Component
public class WiktionaryPages {

  /** Wikimedia pide que cada cliente se identifique con su propio User-Agent. */
  static final String USER_AGENT = "ListenUp/1.0 (English dictation practice app)";

  /** La sección en inglés: desde "==English==" hasta la siguiente lengua ("==French=="). */
  private static final Pattern ENGLISH_SECTION =
      Pattern.compile("^==English==$(.*?)(?=^==[^=]|\\z)", Pattern.MULTILINE | Pattern.DOTALL);

  private final RestClient client;

  public WiktionaryPages(
      RestClient.Builder builder, @Value("${app.wiktionary.base-url}") String baseUrl) {
    this.client =
        builder.baseUrl(baseUrl).defaultHeader(HttpHeaders.USER_AGENT, USER_AGENT).build();
  }

  /**
   * Texto completo de una página, o vacío si no existe.
   *
   * @throws DictionaryUnavailableException si Wiktionary no responde o falla
   */
  public Optional<String> raw(String title) {
    try {
      // Bytes y UTF-8 a mano: sin charset en la respuesta, Spring leería Latin-1 y rompería la IPA.
      byte[] page =
          client
              .get()
              .uri(uri ->
                  uri.queryParam("title", "{title}").queryParam("action", "raw").build(title))
              .retrieve()
              .body(byte[].class);
      return Optional.of(page == null ? "" : new String(page, StandardCharsets.UTF_8));
    } catch (HttpClientErrorException exception) {
      if (exception.getStatusCode() == HttpStatus.NOT_FOUND) {
        return Optional.empty();
      }
      throw new DictionaryUnavailableException(exception);
    } catch (RestClientException exception) {
      throw new DictionaryUnavailableException(exception);
    }
  }

  /** Solo la sección en inglés de una página, o vacío si no existe o no tiene. */
  public Optional<String> english(String title) {
    return raw(title).flatMap(WiktionaryPages::englishSection);
  }

  static Optional<String> englishSection(String wikitext) {
    Matcher section = ENGLISH_SECTION.matcher(wikitext);
    return section.find() ? Optional.of(section.group(1)) : Optional.empty();
  }
}
