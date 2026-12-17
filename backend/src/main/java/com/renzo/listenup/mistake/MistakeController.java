package com.renzo.listenup.mistake;

import com.renzo.listenup.common.security.CurrentUser;
import com.renzo.listenup.grammar.GrammarService;
import com.renzo.listenup.grammar.GrammarService.ExamExercise;
import com.renzo.listenup.mistake.Mistake.Source;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** La tabla de fallos del usuario y la ronda para repasar los de gramática. */
@RestController
@RequestMapping("/api/mistakes")
public class MistakeController {

  /**
   * Un fallo tal como lo ve el navegador.
   *
   * @param mastered si ya se ha acertado bastantes veces en el repaso
   */
  public record MistakeView(
      long id,
      Source source,
      String topic,
      String topicTitle,
      String prompt,
      String lastAnswer,
      String expected,
      int timesWrong,
      Instant lastWrongAt,
      Instant nextReviewAt,
      boolean mastered) {

    static MistakeView of(Mistake mistake) {
      return new MistakeView(
          mistake.getId(),
          mistake.getSource(),
          mistake.getTopic(),
          mistake.getTopicTitle(),
          mistake.getPrompt(),
          mistake.getLastAnswer(),
          mistake.getExpected(),
          mistake.getTimesWrong(),
          mistake.getLastWrongAt(),
          mistake.getNextReviewAt(),
          mistake.getMasteredAt() != null);
    }
  }

  private final MistakeService mistakes;
  private final GrammarService grammar;

  public MistakeController(MistakeService mistakes, GrammarService grammar) {
    this.mistakes = mistakes;
    this.grammar = grammar;
  }

  /** Todos los fallos (los más recientes primero), de gramática, exámenes y dictado. */
  @GetMapping
  public List<MistakeView> list(@AuthenticationPrincipal Jwt token) {
    return mistakes.recent(CurrentUser.id(token)).stream().map(MistakeView::of).toList();
  }

  /**
   * Los ejercicios de gramática fallados para repasarlos: los que tocan hoy o, con {@code all},
   * todos los que aún no se han aprendido. Se corrigen con la corrección normal de los temas.
   */
  @GetMapping("/grammar")
  public List<ExamExercise> grammarReview(
      @RequestParam(defaultValue = "false") boolean all, @AuthenticationPrincipal Jwt token) {
    return grammar.exercises(
        mistakes.grammarToReview(CurrentUser.id(token), all).stream()
            .limit(20)
            .map(mistake -> Map.entry(mistake.getTopic(), Integer.parseInt(mistake.getItem())))
            .toList());
  }
}
