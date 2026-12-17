package com.renzo.listenup.exam;

import com.renzo.listenup.activity.ActivityService;
import com.renzo.listenup.clip.ClipResponse;
import com.renzo.listenup.clip.ClipService;
import com.renzo.listenup.common.security.CurrentUser;
import com.renzo.listenup.grammar.GrammarService;
import com.renzo.listenup.grammar.GrammarService.ExamExercise;
import com.renzo.listenup.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * Modo examen, en dos partes. Listening: 10 clips al azar; el frontend elige una parte de cada uno
 * y la corrige con el {@code check} de una línea (no guarda intentos). Grammar: 10 ejercicios al
 * azar de todos los temas, corregidos con el {@code check} de gramática. La nota y el nivel
 * orientativo los calcula el frontend, que al terminar los guarda para verlos en Progress (sin XP:
 * es para medirse).
 */
@RestController
public class ExamController {

  static final int EXAM_LENGTH = 10;

  /** Lo que manda el navegador al terminar; el nivel es A1…C2, o nada si no salió ninguno. */
  public record ResultRequest(
      @DecimalMin("0") @DecimalMax("10") double listeningScore,
      @Min(0) @Max(EXAM_LENGTH) int grammarRight,
      @Min(0) @Max(EXAM_LENGTH) int grammarTotal,
      @Pattern(regexp = "[ABC][12]") String estimatedLevel) {}

  public record ResultView(
      double listeningScore,
      int grammarRight,
      int grammarTotal,
      String estimatedLevel,
      Instant createdAt) {}

  private final ClipService clips;
  private final GrammarService grammar;
  private final ExamResultRepository results;
  private final UserRepository users;
  private final ActivityService activities;

  public ExamController(
      ClipService clips,
      GrammarService grammar,
      ExamResultRepository results,
      UserRepository users,
      ActivityService activities) {
    this.clips = clips;
    this.grammar = grammar;
    this.results = results;
    this.users = users;
    this.activities = activities;
  }

  @GetMapping("/api/exam/clips")
  public List<ClipResponse> clips() {
    return clips.random(EXAM_LENGTH);
  }

  @GetMapping("/api/exam/grammar")
  public List<ExamExercise> grammar() {
    return grammar.randomExercises(EXAM_LENGTH);
  }

  /** Guarda el resultado. Cuenta como práctica del día (racha), pero no da XP. */
  @PostMapping("/api/exam/results")
  @ResponseStatus(HttpStatus.CREATED)
  @Transactional
  public ResultView save(
      @Valid @RequestBody ResultRequest request, @AuthenticationPrincipal Jwt token) {
    if (request.grammarRight() > request.grammarTotal()) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "More right answers than questions");
    }
    UUID userId = CurrentUser.id(token);
    ExamResult result =
        results.save(
            new ExamResult(
                users.getReferenceById(userId),
                request.listeningScore(),
                request.grammarRight(),
                request.grammarTotal(),
                request.estimatedLevel()));
    activities.examTaken(userId);
    return result.view();
  }

  /** Los últimos 10 exámenes, del más reciente al más antiguo. */
  @GetMapping("/api/exam/results")
  @Transactional(readOnly = true)
  public List<ResultView> results(@AuthenticationPrincipal Jwt token) {
    return results.findTop10ByUserIdOrderByCreatedAtDesc(CurrentUser.id(token)).stream()
        .map(ExamResult::view)
        .toList();
  }
}
