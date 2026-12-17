package com.renzo.listenup.dictionary;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.client.ResponseCreator;
import org.springframework.web.client.RestClient;

/** MyMemory y DeepL se simulan con MockRestServiceServer: los tests no salen a internet. */
class MachineTranslatorTest {

  private static final String MYMEMORY = "https://mt.test";
  private static final String DEEPL = "https://deepl.test";

  private MockRestServiceServer server;

  private MachineTranslator translator(String email, String deeplKey) {
    RestClient.Builder builder = RestClient.builder();
    server = MockRestServiceServer.bindTo(builder).build();
    return new MachineTranslator(builder, MYMEMORY, email, DEEPL, deeplKey);
  }

  @Test
  void sendsTheContactEmailToMyMemoryWhenThereIsOne() {
    MachineTranslator translator = translator("me@example.test", "");
    server
        .expect(requestTo(startsWith(MYMEMORY + "/get?q=Good%20morning")))
        .andExpect(requestTo(containsString("de=me@example.test")))
        .andRespond(myMemory(200, "Buenos días"));

    assertThat(translator.toSpanish("Good morning")).contains("Buenos días");
    server.verify();
  }

  @Test
  void withoutAnEmailMyMemoryIsAskedWithoutIt() {
    MachineTranslator translator = translator("  ", "");
    server.expect(requestTo(not(containsString("de=")))).andRespond(myMemory(200, "Buenos días"));

    assertThat(translator.toSpanish("Good morning")).contains("Buenos días");
    server.verify();
  }

  @Test
  void anEmptyQuotaOrAnErrorGivesNoTranslationAndIsNotCached() {
    MachineTranslator translator = translator("", "");
    server.expect(requestTo(startsWith(MYMEMORY))).andRespond(myMemory(429, "MYMEMORY WARNING"));
    server
        .expect(requestTo(startsWith(MYMEMORY)))
        .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));
    server.expect(requestTo(startsWith(MYMEMORY))).andRespond(myMemory(200, "Buenos días"));

    assertThat(translator.toSpanish("Good morning")).isEmpty();
    assertThat(translator.toSpanish("Good morning")).isEmpty();
    assertThat(translator.toSpanish("Good morning")).contains("Buenos días");
    server.verify();
  }

  @Test
  void withAKeyDeeplIsUsedFirst() {
    MachineTranslator translator = translator("", "secret-key:fx");
    server
        .expect(requestTo(DEEPL + "/v2/translate"))
        .andExpect(method(HttpMethod.POST))
        .andExpect(header(HttpHeaders.AUTHORIZATION, "DeepL-Auth-Key secret-key:fx"))
        .andExpect(
            content()
                .json(
                    "{\"text\":[\"Good morning\"],\"source_lang\":\"EN\",\"target_lang\":\"ES\"}"))
        .andRespond(
            withSuccess(
                "{\"translations\":[{\"detected_source_language\":\"EN\",\"text\":\"Buenos días\"}]}",
                MediaType.APPLICATION_JSON));

    assertThat(translator.toSpanish("Good morning")).contains("Buenos días");
    // La segunda vez sale de la caché: ninguna petición más.
    assertThat(translator.toSpanish("good morning ")).contains("Buenos días");
    server.verify();
  }

  @Test
  void whenDeeplFailsMyMemoryIsTheBackup() {
    MachineTranslator translator = translator("", "secret-key:fx");
    // 456: se acabaron los caracteres del mes.
    server
        .expect(requestTo(DEEPL + "/v2/translate"))
        .andRespond(withStatus(HttpStatusCode.valueOf(456)));
    server
        .expect(requestTo(startsWith(MYMEMORY + "/get")))
        .andRespond(myMemory(200, "Buenos días"));

    assertThat(translator.toSpanish("Good morning")).contains("Buenos días");
    server.verify();
  }

  private static ResponseCreator myMemory(int status, String translation) {
    return withSuccess(
        "{\"responseStatus\":"
            + status
            + ",\"responseData\":{\"translatedText\":\""
            + translation
            + "\"}}",
        MediaType.APPLICATION_JSON);
  }
}
