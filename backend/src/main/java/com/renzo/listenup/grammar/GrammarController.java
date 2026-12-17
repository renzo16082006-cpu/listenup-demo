package com.renzo.listenup.grammar;

import com.renzo.listenup.common.security.CurrentUser;
import com.renzo.listenup.grammar.GrammarService.AttemptResult;
import com.renzo.listenup.grammar.GrammarService.ExamExercise;
import com.renzo.listenup.grammar.GrammarService.ExerciseCheck;
import com.renzo.listenup.grammar.GrammarService.RoundAnswer;
import com.renzo.listenup.grammar.GrammarService.TopicSummary;
import com.renzo.listenup.grammar.GrammarService.TopicView;
import com.renzo.listenup.grammar.GrammarTopic.Difficulty;
import com.renzo.listenup.grammar.GrammarTopic.Exercise;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Set;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Ejercicios de gramática. Leer los temas es público; corregir y guardar la nota exige sesión.
 *
 * <p>Cada tema tiene tres niveles y cada petición trae una ronda distinta, al azar, del nivel
 * pedido. La ronda llega sin respuestas; cada ejercicio se corrige en el servidor al contestarlo, y
 * la nota que se guarda también la calcula el servidor.
 */
@RestController
@RequestMapping("/api/grammar/topics")
public class GrammarController {

  public record AttemptRequest(
      @NotNull Difficulty level,
      @Min(0) int step,
      @NotNull @Size(max = 100) List<@NotNull @Valid RoundAnswerRequest> answers) {}

  public record RoundAnswerRequest(
      int index, @Size(max = Exercise.MAX_ANSWER_LENGTH) String answer) {}

  public record ExerciseAnswer(@NotNull @Size(max = Exercise.MAX_ANSWER_LENGTH) String answer) {}

  private final GrammarService service;

  public GrammarController(GrammarService service) {
    this.service = service;
  }

  @GetMapping
  public List<TopicSummary> topics(@AuthenticationPrincipal Jwt token) {
    return service.topics(CurrentUser.idOrNull(token));
  }

  @GetMapping("/{slug}")
  public TopicView topic(
      @PathVariable String slug,
      @RequestParam(defaultValue = "EASY") Difficulty level,
      @RequestParam(defaultValue = "0") int step,
      @RequestParam(defaultValue = "") Set<Integer> seen) {
    return service.topic(slug, level, step, seen);
  }

  @PostMapping("/{slug}/exercises/{index}/check")
  public ExerciseCheck check(
      @PathVariable String slug,
      @PathVariable int index,
      @Valid @RequestBody ExerciseAnswer request,
      @AuthenticationPrincipal Jwt token) {
    return service.check(slug, index, request.answer(), CurrentUser.id(token));
  }

  /** Ronda mezclada de todos los temas de un bloque ("Basic"...), sin respuestas. */
  @GetMapping("/practice/mixed")
  public List<ExamExercise> mixed(
      @RequestParam String group, @RequestParam(defaultValue = "10") int count) {
    return service.mixed(group, Math.clamp(count, 1, 30));
  }

  /** Prueba de nivel de un bloque: dos ejercicios de cada tema. */
  @GetMapping("/practice/placement")
  public List<ExamExercise> placement(@RequestParam String group) {
    return service.placement(group);
  }

  @PostMapping("/{slug}/attempts")
  public AttemptResult submit(
      @PathVariable String slug,
      @Valid @RequestBody AttemptRequest request,
      @AuthenticationPrincipal Jwt token) {
    List<RoundAnswer> answers =
        request.answers().stream()
            .map(answer -> new RoundAnswer(answer.index(), answer.answer()))
            .toList();
    return service.submit(CurrentUser.id(token), slug, request.level(), request.step(), answers);
  }
}
