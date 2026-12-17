package com.renzo.listenup.mistake;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import com.renzo.listenup.grammar.GrammarCatalog;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;

class MistakeApiIntegrationTest extends IntegrationTest {

  private static final String CHECK = "/api/grammar/topics/do-does/exercises/0/check";

  @Autowired private GrammarCatalog catalog;

  @Test
  void aWrongGrammarAnswerIsSavedAndComesBackForReviewUntilItIsLearnt() {
    TestRestTemplate user = newUser();
    String right = catalog.get("do-does").exercises().get(0).answers().getFirst();

    user.postForObject(CHECK, Map.of("answer", "zzz"), JsonNode.class);
    user.postForObject(CHECK, Map.of("answer", "yyy"), JsonNode.class);

    JsonNode mistakes = user.getForObject("/api/mistakes", JsonNode.class);
    assertThat(mistakes).hasSize(1);
    JsonNode mistake = mistakes.get(0);
    assertThat(mistake.get("source").asText()).isEqualTo("GRAMMAR");
    assertThat(mistake.get("topic").asText()).isEqualTo("do-does");
    assertThat(mistake.get("lastAnswer").asText()).isEqualTo("yyy");
    assertThat(mistake.get("expected").asText()).isEqualTo(right);
    assertThat(mistake.get("timesWrong").asInt()).isEqualTo(2);
    assertThat(mistake.get("mastered").asBoolean()).isFalse();

    // Hoy no toca (vuelve mañana), pero se puede repasar todo lo no aprendido.
    assertThat(user.getForObject("/api/mistakes/grammar", JsonNode.class)).isEmpty();
    JsonNode review = user.getForObject("/api/mistakes/grammar?all=true", JsonNode.class);
    assertThat(review).hasSize(1);
    assertThat(review.get(0).get("slug").asText()).isEqualTo("do-does");
    assertThat(review.get(0).get("index").asInt()).isZero();
    assertThat(review.get(0).has("answers")).isFalse();

    for (int time = 0; time < 3; time++) {
      user.postForObject(CHECK, Map.of("answer", right), JsonNode.class);
    }
    assertThat(
            user.getForObject("/api/mistakes", JsonNode.class).get(0).get("mastered").asBoolean())
        .isTrue();
    assertThat(user.getForObject("/api/mistakes/grammar?all=true", JsonNode.class)).isEmpty();
  }

  @Test
  void eachUserOnlySeesTheirOwnMistakesAndGuestsNone() {
    newUser().postForObject(CHECK, Map.of("answer", "zzz"), JsonNode.class);

    assertThat(newUser().getForObject("/api/mistakes", JsonNode.class)).isEmpty();
    assertThat(rest.getForEntity("/api/mistakes", String.class).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void mixedRoundsAndThePlacementTestUseOnlyTheTopicsOfTheBlock() {
    TestRestTemplate user = newUser();
    Set<String> basic = new HashSet<>();
    catalog.all().stream()
        .filter(topic -> topic.group().equals("Basic"))
        .forEach(topic -> basic.add(topic.slug()));

    JsonNode mixed =
        user.getForObject("/api/grammar/topics/practice/mixed?group=Basic", JsonNode.class);
    assertThat(mixed).hasSize(10);
    mixed.forEach(each -> assertThat(basic).contains(each.get("slug").asText()));

    JsonNode placement =
        user.getForObject("/api/grammar/topics/practice/placement?group=basic", JsonNode.class);
    assertThat(placement).hasSize(basic.size() * 2);
    assertThat(
            user.getForEntity("/api/grammar/topics/practice/mixed?group=Nope", String.class)
                .getStatusCode())
        .isEqualTo(HttpStatus.NOT_FOUND);
  }
}
