package com.renzo.listenup.dictionary;

import static org.assertj.core.api.Assertions.assertThat;

import com.renzo.listenup.IntegrationTest;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpStatus;

/**
 * Solo se prueban peticiones que se rechazan antes de llamar al diccionario externo; el formato de
 * las respuestas se prueba en {@link DictionaryServiceTest} sin salir a internet.
 */
class DictionaryApiIntegrationTest extends IntegrationTest {

  @ParameterizedTest
  @ValueSource(
      strings = {"two words", "abc123", "-dash", "abcdefghijabcdefghijabcdefghijabcdefghijk"})
  void onlyAcceptsASingleWordAndGuestsCanUseIt(String word) {
    // Un invitado recibe 400 (y no 401): la ruta es pública.
    assertThat(rest.getForEntity("/api/dictionary/{word}", String.class, word).getStatusCode())
        .isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(
            rest.getForEntity("/api/dictionary/{word}/pronunciation", String.class, word)
                .getStatusCode())
        .isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(
            rest.getForEntity("/api/dictionary/{word}/spanish", String.class, word).getStatusCode())
        .isEqualTo(HttpStatus.BAD_REQUEST);
  }
}
