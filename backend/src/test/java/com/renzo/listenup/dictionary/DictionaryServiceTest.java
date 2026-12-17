package com.renzo.listenup.dictionary;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withResourceNotFound;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.renzo.listenup.common.error.NotFoundException;
import com.renzo.listenup.dictionary.DictionaryResponse.Definition;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.ExpectedCount;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

/** Wiktionary se simula con MockRestServiceServer: los tests no salen a internet. */
class DictionaryServiceTest {

  private static final String BASE_URL = "https://dictionary.test/definition";

  /** Mismo formato que la API real: por idioma, por tipo de palabra, con HTML. */
  private static final String WEIRD =
      """
      {"en":[
        {"partOfSpeech":"Symbol","definitions":[
          {"definition":"A symbol."},{"definition":"Another."},{"definition":"More."}]},
        {"partOfSpeech":"Adjective","definitions":[
          {"definition":"Having an <a href=\\"/wiki/unusually\\">unusually</a> strange character.",
           "examples":["There are lots of <b>weird</b> people &amp; places here."]},
          {"definition":"Bizarre.<style>.mw-parser-output .defdate{font-size:smaller}</style>"},
          {"definition":"Third."},{"definition":"Fourth."},{"definition":"Fifth."}]},
        {"partOfSpeech":"Noun","definitions":[{"definition":"Fate; destiny."}]},
        {"partOfSpeech":"Noun","definitions":[{"definition":"A prediction.","examples":[""]}]}],
       "es":[{"partOfSpeech":"Adjective","definitions":[{"definition":"Not English."}]}]}
      """;

  private MockRestServiceServer server;
  private DictionaryService dictionary;

  @BeforeEach
  void setUp() {
    RestClient.Builder builder = RestClient.builder();
    server = MockRestServiceServer.bindTo(builder).build();
    dictionary = new DictionaryService(builder, BASE_URL);
  }

  @Test
  void groupsTheEnglishMeaningsAsPlainTextWithTheMainUsageFirst() {
    server
        .expect(requestTo(BASE_URL + "/weird"))
        .andExpect(header(HttpHeaders.USER_AGENT, "ListenUp/1.0 (English dictation practice app)"))
        .andRespond(withSuccess(WEIRD, MediaType.APPLICATION_JSON));

    DictionaryResponse result = dictionary.lookUp("weird");

    assertThat(result.word()).isEqualTo("weird");
    assertThat(result.sourceUrl()).isEqualTo("https://en.wiktionary.org/wiki/weird");
    // Orden de Wiktionary; los símbolos al final. Los dos grupos de nombres se juntan.
    assertThat(result.meanings())
        .extracting("partOfSpeech")
        .containsExactly("adjective", "noun", "symbol");
    assertThat(result.meanings().getFirst().definitions())
        .hasSize(4)
        .startsWith(
            new Definition(
                "Having an unusually strange character.",
                "There are lots of weird people & places here."),
            new Definition("Bizarre.", null));
    assertThat(result.meanings().get(1).definitions())
        .containsExactly(
            new Definition("Fate; destiny.", null), new Definition("A prediction.", null));
  }

  @Test
  void triesTheWordAsWrittenAndThenInLowerCase() {
    server.expect(requestTo(BASE_URL + "/You%27re")).andRespond(withResourceNotFound());
    server
        .expect(requestTo(BASE_URL + "/you%27re"))
        .andRespond(
            withSuccess(
                """
                {"en":[{"partOfSpeech":"Contraction","definitions":[{"definition":"You are."}]}]}
                """,
                MediaType.APPLICATION_JSON));

    assertThat(dictionary.lookUp("You’re").word()).isEqualTo("you're");
    server.verify();
  }

  @Test
  void asksTheDictionaryOnlyOncePerWord() {
    server
        .expect(ExpectedCount.once(), requestTo(BASE_URL + "/gonna"))
        .andRespond(
            withSuccess(
                """
                {"en":[{"partOfSpeech":"Verb","definitions":[{"definition":"Going to."}]}]}
                """,
                MediaType.APPLICATION_JSON));

    dictionary.lookUp("gonna");
    dictionary.lookUp("gonna");

    server.verify();
  }

  @Test
  void aWordWithoutEnglishMeaningsIsNotFound() {
    server
        .expect(requestTo(BASE_URL + "/casa"))
        .andRespond(
            withSuccess(
                """
                {"es":[{"partOfSpeech":"Noun","definitions":[{"definition":"house"}]}]}
                """,
                MediaType.APPLICATION_JSON));

    assertThatThrownBy(() -> dictionary.lookUp("casa")).isInstanceOf(NotFoundException.class);
  }

  @Test
  void anUnknownWordIsNotFoundAndIsAlsoCached() {
    server
        .expect(ExpectedCount.once(), requestTo(BASE_URL + "/blorp"))
        .andRespond(withResourceNotFound());

    assertThatThrownBy(() -> dictionary.lookUp("blorp")).isInstanceOf(NotFoundException.class);
    assertThatThrownBy(() -> dictionary.lookUp("blorp")).isInstanceOf(NotFoundException.class);
    server.verify();
  }

  @Test
  void aFailingDictionaryIsReportedAsUnavailableAndNotCached() {
    server
        .expect(ExpectedCount.twice(), requestTo(BASE_URL + "/house"))
        .andRespond(withServerError());

    assertThatThrownBy(() -> dictionary.lookUp("house"))
        .isInstanceOf(DictionaryUnavailableException.class);
    assertThatThrownBy(() -> dictionary.lookUp("house"))
        .isInstanceOf(DictionaryUnavailableException.class);
    server.verify();
  }
}
