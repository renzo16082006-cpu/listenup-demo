package com.renzo.listenup.dictionary;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withResourceNotFound;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.renzo.listenup.common.error.NotFoundException;
import com.renzo.listenup.dictionary.PronunciationResponse.Sound;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.ExpectedCount;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

/** Wiktionary se simula con MockRestServiceServer: los tests no salen a internet. */
class PronunciationServiceTest {

  private static final String BASE_URL = "https://wiki.test/w/index.php";

  /** Trozo real (simplificado) del texto de la página "sheep" de Wiktionary. */
  private static final String SHEEP =
      """
      ==English==
      ===Pronunciation===
      * {{IPA|en|/ˈʃiːp/}}
      * {{audio|en|En-uk-a sheep.ogg|a=RP}}
      * {{audio|en|En-us-sheep.ogg|a=GA}}
      * {{audio|en|LL-Q1860 (eng)-Naomi-sheep.wav|a=GA}}
      * {{audio|en|En-nz-sheep.ogg|a=NZ}}

      ==Dutch==
      * {{IPA|nl|/ʃip/}}
      * {{audio|nl|Nl-sheep.ogg}}
      """;

  private MockRestServiceServer server;
  private PronunciationService pronunciation;

  @BeforeEach
  void setUp() {
    RestClient.Builder builder = RestClient.builder();
    server = MockRestServiceServer.bindTo(builder).build();
    pronunciation = new PronunciationService(new WiktionaryPages(builder, BASE_URL));
  }

  @Test
  void readsTheEnglishTranscriptionAndOneRecordingPerAccentWithUsFirst() {
    server
        .expect(requestTo(BASE_URL + "?title=sheep&action=raw"))
        .andExpect(header(HttpHeaders.USER_AGENT, "ListenUp/1.0 (English dictation practice app)"))
        .andRespond(withSuccess(SHEEP, MediaType.TEXT_PLAIN));

    PronunciationResponse result = pronunciation.lookUp("sheep");

    assertThat(result.word()).isEqualTo("sheep");
    assertThat(result.sounds())
        .extracting(Sound::accent)
        // NZ no es uno de los acentos que se distinguen: va al final, sin etiqueta.
        .containsExactly("US", "UK", null);
    assertThat(result.sounds()).allSatisfy(sound -> assertThat(sound.ipa()).isEqualTo("/ˈʃiːp/"));
    assertThat(result.sounds().getFirst().audioUrl())
        .isEqualTo(
            "https://upload.wikimedia.org/wikipedia/commons/transcoded/8/82/"
                + "En-us-sheep.ogg/En-us-sheep.ogg.mp3");
  }

  @Test
  void buildsTheMp3AddressOfAFileWithSpacesAndBrackets() {
    assertThat(PronunciationService.mp3Url("LL-Q1860 (eng)-Back ache-think.wav"))
        .isEqualTo(
            "https://upload.wikimedia.org/wikipedia/commons/transcoded/7/7a/"
                + "LL-Q1860_(eng)-Back_ache-think.wav/LL-Q1860_(eng)-Back_ache-think.wav.mp3");
  }

  @Test
  void triesTheWordAsWrittenAndThenInLowerCase() {
    server
        .expect(requestTo(BASE_URL + "?title=You%27re&action=raw"))
        .andRespond(withResourceNotFound());
    server
        .expect(requestTo(BASE_URL + "?title=you%27re&action=raw"))
        .andRespond(withSuccess("==English==\n* {{IPA|en|/jʊə/}}\n", MediaType.TEXT_PLAIN));

    PronunciationResponse result = pronunciation.lookUp("You’re");

    assertThat(result.word()).isEqualTo("you're");
    assertThat(result.sounds()).containsExactly(new Sound(null, "/jʊə/", null));
  }

  @Test
  void aPageWithoutEnglishPronunciationIsNotFoundAndCached() {
    server
        .expect(ExpectedCount.once(), requestTo(BASE_URL + "?title=casa&action=raw"))
        .andRespond(withSuccess("==Spanish==\n* {{IPA|es|/ˈkasa/}}\n", MediaType.TEXT_PLAIN));

    assertThatThrownBy(() -> pronunciation.lookUp("casa")).isInstanceOf(NotFoundException.class);
    assertThatThrownBy(() -> pronunciation.lookUp("casa")).isInstanceOf(NotFoundException.class);
    server.verify();
  }

  @Test
  void aFailingWiktionaryIsReportedAsUnavailable() {
    server.expect(requestTo(BASE_URL + "?title=house&action=raw")).andRespond(withServerError());

    assertThatThrownBy(() -> pronunciation.lookUp("house"))
        .isInstanceOf(DictionaryUnavailableException.class);
  }
}
