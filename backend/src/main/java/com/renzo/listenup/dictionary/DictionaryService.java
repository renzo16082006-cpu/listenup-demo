package com.renzo.listenup.dictionary;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.common.error.NotFoundException;
import com.renzo.listenup.dictionary.DictionaryResponse.Definition;
import com.renzo.listenup.dictionary.DictionaryResponse.Meaning;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.HtmlUtils;

/**
 * Busca el significado de una palabra en Wiktionary (su API REST de definiciones). No es IA: es un
 * diccionario de verdad, hecho por personas. El backend hace de intermediario para que el navegador
 * solo hable con nuestra API, para dar siempre el mismo formato (texto, sin el HTML de Wiktionary)
 * y para guardar las respuestas en caché (las palabras se repiten mucho entre usuarios).
 */
@Service
public class DictionaryService {

  private static final int MAX_DEFINITIONS_PER_MEANING = 4;
  private static final int MAX_CACHED_WORDS = 2_000;
  private static final String WIKTIONARY_PAGE = "https://en.wiktionary.org/wiki/";

  /** Wikimedia pide que cada cliente se identifique con su propio User-Agent. */
  private static final String USER_AGENT = "ListenUp/1.0 (English dictation practice app)";

  /** Tipos de palabra que casi nunca son lo que se busca desde una frase de una serie. */
  private static final Set<String> NOT_FOR_SENTENCES = Set.of("letter", "symbol", "numeral");

  /** Bloques de estilo que Wiktionary mete dentro de algunas definiciones. */
  private static final Pattern STYLE = Pattern.compile("<style[^>]*>.*?</style>", Pattern.DOTALL);

  private static final Pattern TAG = Pattern.compile("<[^>]+>");
  private static final Pattern SPACES = Pattern.compile("\\s+");

  private final RestClient client;

  // shortcut: caché en memoria que se vacía entera al llenarse; con varias instancias del backend,
  // pasarla a una tabla o a Redis.
  private final Map<String, Optional<DictionaryResponse>> cache = new ConcurrentHashMap<>();

  public DictionaryService(
      RestClient.Builder builder, @Value("${app.dictionary.base-url}") String baseUrl) {
    this.client =
        builder.baseUrl(baseUrl).defaultHeader(HttpHeaders.USER_AGENT, USER_AGENT).build();
  }

  /**
   * @param rawWord una palabra suelta (el controlador ya ha comprobado el formato)
   * @throws NotFoundException si el diccionario no la conoce
   * @throws DictionaryUnavailableException si el diccionario no responde o falla
   */
  public DictionaryResponse lookUp(String rawWord) {
    String word = rawWord.replace('’', '\'');
    if (cache.size() >= MAX_CACHED_WORDS) {
      cache.clear();
    }
    return cache
        .computeIfAbsent(word, this::fetchAnyCase)
        .orElseThrow(() -> new NotFoundException("No definition found for \"" + word + "\""));
  }

  /**
   * Primero tal cual se escribió ("I" es el pronombre; "i", la letra) y, si no existe, en
   * minúsculas (una palabra al principio de la frase, como "You're").
   */
  private Optional<DictionaryResponse> fetchAnyCase(String word) {
    String lowerCase = word.toLowerCase(Locale.ROOT);
    Optional<DictionaryResponse> found = fetch(word);
    return found.isPresent() || lowerCase.equals(word) ? found : fetch(lowerCase);
  }

  /** Un 404 significa "no existe" y se guarda en caché; cualquier otro fallo no se guarda. */
  private Optional<DictionaryResponse> fetch(String word) {
    try {
      JsonNode languages = client.get().uri("/{word}", word).retrieve().body(JsonNode.class);
      return toResponse(word, languages);
    } catch (HttpClientErrorException exception) {
      if (exception.getStatusCode() == HttpStatus.NOT_FOUND) {
        return Optional.empty();
      }
      throw new DictionaryUnavailableException(exception);
    } catch (RestClientException exception) {
      throw new DictionaryUnavailableException(exception);
    }
  }

  /**
   * Wiktionary agrupa por idioma ({@code en}, {@code es}...) y, dentro, por tipo de palabra; una
   * palabra que solo existe en otro idioma cuenta como no encontrada.
   *
   * <p>Se respeta el orden de Wiktionary, que pone primero el uso principal ("couch" es antes
   * nombre que verbo), salvo letras, símbolos y numerales, que van al final: en una frase, "I" es
   * el pronombre, no la letra ni el símbolo del yodo.
   */
  static Optional<DictionaryResponse> toResponse(String word, JsonNode languages) {
    Map<String, List<Definition>> byPartOfSpeech = new LinkedHashMap<>();
    for (JsonNode meaning : languages.path("en")) {
      List<Definition> definitions =
          byPartOfSpeech.computeIfAbsent(
              meaning.path("partOfSpeech").asText("Other").toLowerCase(Locale.ROOT),
              key -> new ArrayList<>());
      for (JsonNode definition : meaning.path("definitions")) {
        String text = plainText(definition.path("definition").asText());
        if (!text.isEmpty()) {
          definitions.add(new Definition(text, firstExample(definition)));
        }
      }
    }
    List<Meaning> meanings =
        byPartOfSpeech.entrySet().stream()
            .filter(group -> !group.getValue().isEmpty())
            .sorted(Comparator.comparing(group -> NOT_FOR_SENTENCES.contains(group.getKey())))
            .map(group ->
                new Meaning(
                    group.getKey(),
                    group
                        .getValue()
                        .subList(
                            0, Math.min(MAX_DEFINITIONS_PER_MEANING, group.getValue().size()))))
            .toList();
    if (meanings.isEmpty()) {
      return Optional.empty();
    }
    return Optional.of(new DictionaryResponse(word, meanings, WIKTIONARY_PAGE + word));
  }

  private static String firstExample(JsonNode definition) {
    for (JsonNode example : definition.path("examples")) {
      String text = plainText(example.asText());
      if (!text.isEmpty()) {
        return text;
      }
    }
    return null;
  }

  /** Quita las etiquetas HTML y traduce las entidades ({@code &amp;} → {@code &}). */
  static String plainText(String html) {
    String withoutTags = TAG.matcher(STYLE.matcher(html).replaceAll("")).replaceAll("");
    return SPACES.matcher(HtmlUtils.htmlUnescape(withoutTags)).replaceAll(" ").trim();
  }
}
