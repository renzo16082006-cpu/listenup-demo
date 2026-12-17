package com.renzo.listenup.mockexam;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;

class MockExamApiIntegrationTest extends IntegrationTest {

  @Autowired private JdbcTemplate jdbc;

  private static final String READING = "/api/mock-exams/b1-preliminary/reading";

  @Test
  void listsTheB1PreliminaryWithItsReadingPaper() {
    JsonNode exams = newUser().getForObject("/api/mock-exams", JsonNode.class);

    JsonNode b1 = exam(exams, "b1-preliminary");
    assertThat(b1.get("id").asText()).isEqualTo("b1-preliminary");
    JsonNode reading = b1.get("papers").get(0);
    assertThat(reading.get("minutes").asInt()).isEqualTo(45);
    assertThat(reading.get("questions").asInt()).isEqualTo(32);
  }

  @Test
  void thePaperComesWithoutAnswersAndNeedsAnAccount() {
    JsonNode paper = newUser().getForObject(READING, JsonNode.class);

    assertThat(paper.get("parts")).hasSize(6);
    assertThat(paper.toString()).doesNotContain("\"answers\"", "explanation");
    assertThat(rest.getForEntity(READING, String.class).getStatusCode())
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void aPartIsCorrectedOnTheServerWithTheAnswerAndWhy() {
    TestRestTemplate user = newUser();
    // Part 6: una palabra por hueco; mayúsculas y espacios no cuentan, y "which" vale como "that".
    // El navegador manda todas las preguntas, vacías las que no se contestaron.
    Map<String, Object> answers =
        Map.of(
            "answers",
            Map.of("r27", " FOR ", "r28", "of", "r29", "", "r30", "which", "r31", "", "r32", "as"));

    JsonNode results = user.postForObject(READING + "/part6/check", answers, JsonNode.class);

    assertThat(results).hasSize(6);
    assertThat(result(results, "r27").get("correct").asBoolean()).isTrue();
    assertThat(result(results, "r28").get("correct").asBoolean()).isFalse();
    assertThat(result(results, "r28").get("answer").asText()).isEqualTo("after");
    assertThat(result(results, "r28").get("explanationEn").asText()).contains("take care");
    assertThat(result(results, "r29").get("correct").asBoolean()).isFalse();
    assertThat(result(results, "r30").get("correct").asBoolean()).isTrue();
    assertThat(user.postForEntity(READING + "/part9/check", answers, String.class).getStatusCode())
        .isEqualTo(HttpStatus.NOT_FOUND);
  }

  @Test
  void savesTheScoreOfAPaperWithTheTotalFromTheServer() {
    TestRestTemplate user = newUser();

    user.postForObject(READING + "/results", Map.of("correct", 24), JsonNode.class);
    JsonNode results = user.getForObject("/api/mock-exams/results", JsonNode.class);

    assertThat(results).hasSize(1);
    assertThat(results.get(0).get("paperId").asText()).isEqualTo("reading");
    assertThat(results.get(0).get("total").asInt()).isEqualTo(32);
    // Más aciertos que preguntas, o una prueba sin nota (Writing): no se guarda.
    assertThat(
            user.postForEntity(READING + "/results", Map.of("correct", 40), String.class)
                .getStatusCode())
        .isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(
            user.postForEntity(
                    "/api/mock-exams/b1-preliminary/writing/results",
                    Map.of("correct", 1),
                    String.class)
                .getStatusCode())
        .isEqualTo(HttpStatus.BAD_REQUEST);
  }

  @Test
  void theB2FirstHasWordFormationAndKeyWordTransformationsWorthTwoMarks() {
    TestRestTemplate user = newUser();
    String reading = "/api/mock-exams/b2-first/reading";

    JsonNode paper = user.getForObject(reading, JsonNode.class);
    assertThat(paper.get("passMark").asDouble()).isEqualTo(0.6);
    // Cada intento puede traer otra versión de la parte: se mira la forma, no el texto.
    JsonNode formation = paper.get("parts").get(2).get("items").get(0);
    assertThat(formation.get("keyword").asText()).isUpperCase().isNotBlank();
    JsonNode transformation = paper.get("parts").get(3).get("items").get(4);
    assertThat(transformation.get("type").asText()).isEqualTo("TRANSFORMATION");
    assertThat(transformation.get("keyword").asText()).isUpperCase().isNotBlank();
    assertThat(transformation.get("sentence").asText()).contains("____");
    assertThat(transformation.get("points").asInt()).isEqualTo(2);

    // Curly apostrophe and capitals count as the same answer; a near miss gets nothing.
    Map<String, Object> answers =
        Map.of("answers", Map.of("r29", "Wishes she’d studied", "r30", "was cancelled because of"));
    JsonNode results = user.postForObject(reading + "/part4/check", answers, JsonNode.class);
    assertThat(result(results, "r29").get("points").asInt()).isEqualTo(2);
    assertThat(result(results, "r30").get("correct").asBoolean()).isFalse();
    assertThat(result(results, "r30").get("points").asInt()).isZero();
    assertThat(result(results, "r30").get("answer").asText())
        .isEqualTo("was called off because of");

    // 52 questions, but the total is in marks: Part 4 is 6 × 2.
    assertThat(paper.get("parts")).hasSize(7);
    user.postForObject(reading + "/results", Map.of("correct", 40), JsonNode.class);
    JsonNode saved = user.getForObject("/api/mock-exams/results", JsonNode.class);
    assertThat(saved.get(0).get("total").asInt()).isEqualTo(58);
  }

  @Test
  void theB2FirstHasTheThreePapersOfTheRealExam() {
    TestRestTemplate user = newUser();
    JsonNode b2 = exam(user.getForObject("/api/mock-exams", JsonNode.class), "b2-first");

    assertThat(b2.get("papers").findValuesAsText("id"))
        .containsExactly("reading", "writing", "listening");
    assertThat(b2.get("papers").get(2).get("questions").asInt()).isEqualTo(30);
    // Listening Part 2: a short phrase is accepted ("10 pm" for "ten o'clock").
    JsonNode results =
        user.postForObject(
            "/api/mock-exams/b2-first/listening/part2/check",
            Map.of("answers", Map.of("l14", "10 PM", "l13", "seagulls")),
            JsonNode.class);
    assertThat(result(results, "l14").get("correct").asBoolean()).isTrue();
    assertThat(result(results, "l13").get("correct").asBoolean()).isFalse();
  }

  @Test
  void theEoiHasReadingListeningWritingAndMediationWithHalfToPass() {
    TestRestTemplate user = newUser();
    JsonNode eoi = exam(user.getForObject("/api/mock-exams", JsonNode.class), "eoi-b2");

    assertThat(eoi.get("papers").findValuesAsText("id"))
        .containsExactly("reading", "listening", "writing", "mediation");
    JsonNode reading = user.getForObject("/api/mock-exams/eoi-b2/reading", JsonNode.class);
    assertThat(reading.get("passMark").asDouble()).isEqualTo(0.5);
    // La mediación se corrige comparando con el modelo: no tiene nota que guardar.
    assertThat(
            user.postForEntity(
                    "/api/mock-exams/eoi-b2/mediation/results", Map.of("correct", 1), String.class)
                .getStatusCode())
        .isEqualTo(HttpStatus.BAD_REQUEST);
  }

  @Test
  void aptisHasTheCoreTestAndPartsForEachLevel() {
    TestRestTemplate user = newUser();
    JsonNode aptis = exam(user.getForObject("/api/mock-exams", JsonNode.class), "aptis");

    assertThat(aptis.get("papers").findValuesAsText("id"))
        .containsExactly("core", "reading", "listening", "writing");
    assertThat(aptis.get("papers").get(0).get("questions").asInt()).isEqualTo(50);
    JsonNode results =
        user.postForObject(
            "/api/mock-exams/aptis/core/vocab3/check",
            Map.of("answers", Map.of("v11", "B", "v12", "J")),
            JsonNode.class);
    assertThat(result(results, "v11").get("correct").asBoolean()).isTrue();
    assertThat(result(results, "v12").get("correct").asBoolean()).isFalse();
  }

  @Test
  void eachAttemptComesFromItsSeedAndABankGradesOnlyTheQuestionsThatCameOut() {
    TestRestTemplate user = newUser();
    String core = "/api/mock-exams/aptis/core";

    JsonNode first = user.getForObject(core + "?seed=1", JsonNode.class);
    JsonNode again = user.getForObject(core + "?seed=1", JsonNode.class);
    JsonNode other = user.getForObject(core + "?seed=2", JsonNode.class);
    JsonNode grammar = first.get("parts").get(0).get("items");
    // Banco de 50: salen 25, y con la misma semilla las mismas y en el mismo orden.
    assertThat(grammar).hasSize(25);
    assertThat(again).isEqualTo(first);
    assertThat(other.get("parts").get(0).get("items")).isNotEqualTo(grammar);

    // Se corrigen solo las que salieron (las que manda el navegador), no las 50.
    JsonNode item = grammar.get(0);
    JsonNode results =
        user.postForObject(
            core + "/grammar/check",
            Map.of("answers", Map.of(item.get("id").asText(), "")),
            JsonNode.class);
    assertThat(results).hasSize(1);
    // El total no cambia con el banco: 25 de gramática + 25 de vocabulario.
    user.postForObject(core + "/results", Map.of("correct", 30), JsonNode.class);
    JsonNode saved = user.getForObject("/api/mock-exams/results", JsonNode.class);
    assertThat(saved.get(0).get("total").asInt()).isEqualTo(50);
  }

  @Test
  void aPartCanComeInDifferentVersionsAndEveryVersionIsCorrected() {
    TestRestTemplate user = newUser();
    java.util.Set<String> versions = new java.util.HashSet<>();
    for (int seed = 0; seed < 20; seed++) {
      versions.add(
          user.getForObject("/api/mock-exams/aptis/reading?seed=" + seed, JsonNode.class)
              .get("parts")
              .get(0)
              .get("id")
              .asText());
    }
    assertThat(versions).containsExactlyInAnyOrder("part1", "part1b");

    JsonNode results =
        user.postForObject(
            "/api/mock-exams/aptis/reading/part1b/check",
            Map.of("answers", Map.of("r25", "study")),
            JsonNode.class);
    assertThat(result(results, "r25").get("correct").asBoolean()).isTrue();
  }

  @Test
  void aUserCanRemoveTheirOwnScoresButNotSomeoneElses() {
    TestRestTemplate owner = newUser();
    JsonNode saved =
        owner.postForObject(READING + "/results", Map.of("correct", 20), JsonNode.class);
    String url = "/api/mock-exams/results/" + saved.get("id").asLong();

    assertThat(newUser().exchange(url, HttpMethod.DELETE, null, String.class).getStatusCode())
        .isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(owner.exchange(url, HttpMethod.DELETE, null, String.class).getStatusCode())
        .isEqualTo(HttpStatus.NO_CONTENT);
    assertThat(owner.getForObject("/api/mock-exams/results", JsonNode.class)).isEmpty();
  }

  @Test
  void aMissedQuestionComesBackToReviewAndGoesFurtherAwayWhenItIsRight() {
    TestRestTemplate user = newUser();
    String part6 = READING + "/part6/check";
    user.postForObject(part6, Map.of("answers", Map.of("r28", "of")), JsonNode.class);

    // No vuelve hasta mañana.
    assertThat(user.getForObject("/api/mock-exams/mistakes", JsonNode.class)).isEmpty();
    jdbc.update(
        "UPDATE mock_exam_mistakes SET next_review_at = now() - interval '1 hour'"
            + " WHERE item_id = 'r28' AND exam_id = 'b1-preliminary'");

    JsonNode due = user.getForObject("/api/mock-exams/mistakes", JsonNode.class);
    assertThat(due).hasSize(1);
    assertThat(due.get(0).get("examTitle").asText()).isEqualTo("B1 practice (Preliminary format)");
    JsonNode part = due.get(0).get("part");
    assertThat(part.get("id").asText()).isEqualTo("part6");
    assertThat(part.get("passage").asText()).contains("(28)");
    assertThat(part.get("items").findValuesAsText("id")).containsExactly("r28");

    // Acertada: se aleja (3 días) y deja de salir hoy.
    JsonNode results =
        user.postForObject(part6, Map.of("answers", Map.of("r28", "after")), JsonNode.class);
    assertThat(results).hasSize(1);
    assertThat(user.getForObject("/api/mock-exams/mistakes", JsonNode.class)).isEmpty();
  }

  private static JsonNode exam(JsonNode exams, String id) {
    for (JsonNode exam : exams) {
      if (exam.get("id").asText().equals(id)) {
        return exam;
      }
    }
    throw new AssertionError("No exam " + id);
  }

  private static JsonNode result(JsonNode results, String id) {
    for (JsonNode result : results) {
      if (result.get("id").asText().equals(id)) {
        return result;
      }
    }
    throw new AssertionError("No result for " + id);
  }
}
