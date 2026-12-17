package com.renzo.listenup.dictionary;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withResourceNotFound;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.renzo.listenup.common.error.NotFoundException;
import com.renzo.listenup.dictionary.SpanishResponse.Sense;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.ExpectedCount;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

/** Wiktionary se simula con MockRestServiceServer: los tests no salen a internet. */
class TranslationServiceTest {

  private static final String BASE_URL = "https://wiki.test/w/index.php";
  private static final String MACHINE_URL = "https://mt.test";

  private MockRestServiceServer server;
  private TranslationService translations;

  @BeforeEach
  void setUp() {
    RestClient.Builder builder = RestClient.builder();
    server = MockRestServiceServer.bindTo(builder).build();
    translations =
        new TranslationService(
            new WiktionaryPages(builder, BASE_URL),
            new MachineTranslator(builder, MACHINE_URL, "", "https://deepl.test", ""));
  }

  @Test
  void readsTheSpanishOfEachMeaningFromTheTranslationTables() {
    respond(
        "couch",
        """
        ==English==
        ====Translations====
        {{trans-top|id=Q1|furniture for [[seating]] of more than one person}}
        * French: {{t+|fr|canapé|m}}
        * Spanish: {{t+|es|sofá|m}}, {{t+|es|sillón|m}}, {{t|es|Couch}}, {{t|es|[[sofá]]​ [[cama]]}}
        {{trans-bottom}}
        {{trans-top-see|causing awe|amazing}}
        * Spanish: {{t+|es|asombroso}}
        {{trans-bottom}}
        {{trans-top|a loanword only}}
        * Spanish: {{t|es|couch}}
        {{trans-bottom}}
        {{trans-top|a table with no Spanish}}
        * German: {{t+|de|Sofa}}
        {{trans-bottom}}
        ==Spanish==
        {{trans-top|not English}}
        * Spanish: {{t|es|nada}}
        {{trans-bottom}}
        """);

    SpanishResponse result = translations.lookUp("couch");

    assertThat(result.senses())
        .containsExactly(
            new Sense(
                "furniture for seating of more than one person",
                List.of("sofá", "sillón", "sofá cama")),
            new Sense("causing awe", List.of("asombroso")));
  }

  @Test
  void usesTheBaseWordOfAConjugatedForm() {
    respond("delivered", "==English==\n# {{infl of|en|deliver||spast}}\n");
    respond(
        "deliver",
        """
        ==English==
        {{trans-top|to bring or transport}}
        * Spanish: {{t+|es|entregar}}, {{t+|es|repartir}}
        {{trans-bottom}}
        """);

    SpanishResponse result = translations.lookUp("delivered");

    assertThat(result.word()).isEqualTo("deliver");
    assertThat(result.senses().getFirst().spanish()).containsExactly("entregar", "repartir");
  }

  @Test
  void readsTheTranslationSubpageOfLongEntries() {
    respond("get", "==English==\n{{see translation subpage|Verb}}\n");
    respond(
        "get/translations",
        """
        {{trans-top|to obtain}}
        * Spanish: {{t+|es|conseguir}}, {{t+|es|obtener}}
        {{trans-bottom}}
        """);

    assertThat(translations.lookUp("get").senses())
        .containsExactly(new Sense("to obtain", List.of("conseguir", "obtener")));
  }

  @Test
  void aWordWithoutSpanishAnywhereIsNotFoundAndWiktionaryIsAskedOnlyOnce() {
    server
        .expect(ExpectedCount.once(), requestTo(BASE_URL + "?title=gonna&action=raw"))
        .andRespond(withSuccess("==English==\n# going to\n", MediaType.TEXT_PLAIN));
    // MyMemory devuelve la misma palabra: no es una traducción.
    machineAnswers("gonna", "gonna");
    machineAnswers("gonna", "gonna");
    server
        .expect(ExpectedCount.once(), requestTo(BASE_URL + "?title=blorp&action=raw"))
        .andRespond(withResourceNotFound());
    // Sin cuota para hoy: tampoco vale como traducción.
    machineAnswers("blorp", "MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS");

    assertThatThrownBy(() -> translations.lookUp("gonna")).isInstanceOf(NotFoundException.class);
    assertThatThrownBy(() -> translations.lookUp("gonna")).isInstanceOf(NotFoundException.class);
    assertThatThrownBy(() -> translations.lookUp("blorp")).isInstanceOf(NotFoundException.class);
    server.verify();
  }

  @Test
  void withoutWiktionaryTheMachineTranslationIsUsedAndMarkedAsAutomatic() {
    server
        .expect(requestTo(BASE_URL + "?title=hangry&action=raw"))
        .andRespond(withResourceNotFound());
    machineAnswers("hangry", "hambriento y enfadado");

    SpanishResponse spanish = translations.lookUp("hangry");

    assertThat(spanish.automatic()).isTrue();
    assertThat(spanish.senses()).containsExactly(new Sense("", List.of("hambriento y enfadado")));
    server.verify();
  }

  private void machineAnswers(String text, String translation) {
    String json =
        "{\"responseStatus\":200,\"responseData\":{\"translatedText\":\"" + translation + "\"}}";
    server
        .expect(requestTo(startsWith(MACHINE_URL + "/get?q=" + text)))
        .andRespond(withSuccess(json, MediaType.APPLICATION_JSON));
  }

  private void respond(String title, String wikitext) {
    server
        .expect(requestTo(BASE_URL + "?title=" + title.replace("/", "%2F") + "&action=raw"))
        .andRespond(withSuccess(wikitext, MediaType.TEXT_PLAIN));
  }
}
