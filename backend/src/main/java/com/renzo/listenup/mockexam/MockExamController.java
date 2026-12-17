package com.renzo.listenup.mockexam;

import com.renzo.listenup.activity.ActivityService;
import com.renzo.listenup.common.error.NotFoundException;
import com.renzo.listenup.common.security.CurrentUser;
import com.renzo.listenup.mistake.Mistake.Source;
import com.renzo.listenup.mistake.MistakeService;
import com.renzo.listenup.mockexam.MockExam.Choice;
import com.renzo.listenup.mockexam.MockExam.Item;
import com.renzo.listenup.mockexam.MockExam.ItemType;
import com.renzo.listenup.mockexam.MockExam.Paper;
import com.renzo.listenup.mockexam.MockExam.Part;
import com.renzo.listenup.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Random;
import java.util.SplittableRandom;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * Exámenes de práctica. Las preguntas salen sin respuestas; cada parte se corrige en el servidor al
 * terminarla, con la respuesta buena y por qué (como en el examen de verdad, al final y no pregunta
 * a pregunta).
 */
@RestController
public class MockExamController {

  public record ExamSummary(String id, String title, String level, List<PaperSummary> papers) {}

  public record PaperSummary(String id, String title, int minutes, int questions) {}

  /**
   * @param passMark parte de la nota que aprueba (0.6 = 60 %)
   */
  public record PaperView(
      String id,
      String title,
      int minutes,
      double passMark,
      List<MockExam.LevelBand> levels,
      List<PartView> parts) {}

  public record PartView(
      String id,
      String title,
      String instructions,
      String passage,
      List<Choice> choices,
      List<MockExam.Line> audio,
      List<ItemView> items) {}

  /**
   * @param writing la tarea de Writing (con el modelo: es práctica, se enseña al terminar), o
   *     {@code null}
   * @param points lo que vale si está bien
   */
  public record ItemView(
      String id,
      ItemType type,
      String prompt,
      List<String> options,
      MockExam.Writing writing,
      List<MockExam.Line> audio,
      String keyword,
      String sentence,
      int points) {}

  public record CheckRequest(
      @NotNull @Size(max = 100) Map<String, @Size(max = 200) String> answers) {}

  /**
   * @param answer la respuesta buena: el texto de la opción, la letra o la palabra
   * @param points lo que se gana: lo que vale la pregunta si está bien, 0 si no
   */
  public record ItemResult(
      String id,
      boolean correct,
      String answer,
      String explanation,
      String explanationEn,
      int points) {}

  /**
   * Nota de una prueba terminada: los puntos conseguidos (el total lo sabe el servidor). En el B1
   * cada pregunta vale 1, así que son los aciertos.
   */
  public record ResultRequest(@Min(0) int correct) {}

  public record ResultView(
      Long id, String examId, String paperId, int correct, int total, Instant createdAt) {}

  /** Una parte con las preguntas falladas que toca repasar hoy, con su texto o su audio. */
  public record ReviewPart(
      String examId, String examTitle, String paperId, String paperTitle, PartView part) {}

  private final MockExamCatalog catalog;
  private final MockExamResultRepository results;
  private final UserRepository users;
  private final ActivityService activities;
  private final MockExamMistakeRepository mistakes;
  private final MistakeService allMistakes;

  public MockExamController(
      MockExamCatalog catalog,
      MockExamResultRepository results,
      UserRepository users,
      ActivityService activities,
      MockExamMistakeRepository mistakes,
      MistakeService allMistakes) {
    this.catalog = catalog;
    this.results = results;
    this.users = users;
    this.activities = activities;
    this.mistakes = mistakes;
    this.allMistakes = allMistakes;
  }

  /** Guarda la nota de una prueba con nota (no el Writing). Cuenta para la racha, sin XP. */
  @PostMapping("/api/mock-exams/{exam}/{paper}/results")
  @ResponseStatus(HttpStatus.CREATED)
  @Transactional
  public ResultView saveResult(
      @PathVariable String exam,
      @PathVariable String paper,
      @Valid @RequestBody ResultRequest request,
      @AuthenticationPrincipal Jwt token) {
    int total =
        catalog.paper(exam, paper).parts().stream()
            .filter(MockExamController::scored)
            .mapToInt(Part::marks)
            .sum();
    if (total == 0 || request.correct() > total) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Not a valid score for this paper");
    }
    UUID userId = CurrentUser.id(token);
    MockExamResult saved =
        results.save(
            new MockExamResult(
                users.getReferenceById(userId), exam, paper, request.correct(), total));
    activities.examTaken(userId);
    return saved.view();
  }

  /** Quita una nota (una de prueba, una que no cuenta). Solo las propias: si no, 404. */
  @DeleteMapping("/api/mock-exams/results/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @Transactional
  public void deleteResult(@PathVariable Long id, @AuthenticationPrincipal Jwt token) {
    if (results.deleteByIdAndUserId(id, CurrentUser.id(token)) == 0) {
      throw new NotFoundException("Result not found");
    }
  }

  /** Las últimas 20 notas, de la más reciente a la más antigua. */
  @GetMapping("/api/mock-exams/results")
  @Transactional(readOnly = true)
  public List<ResultView> results(@AuthenticationPrincipal Jwt token) {
    return results.findTop20ByUserIdOrderByCreatedAtDesc(CurrentUser.id(token)).stream()
        .map(MockExamResult::view)
        .toList();
  }

  @GetMapping("/api/mock-exams")
  public List<ExamSummary> exams() {
    return catalog.all().stream()
        .map(exam ->
            new ExamSummary(
                exam.id(),
                exam.title(),
                exam.level(),
                exam.papers().stream()
                    .map(paper ->
                        new PaperSummary(
                            paper.id(),
                            paper.title(),
                            paper.minutes(),
                            // El Writing no cuenta: son tareas, no preguntas con respuesta.
                            paper.parts().stream()
                                .filter(MockExamController::scored)
                                .mapToInt(Part::questions)
                                .sum()))
                    .toList()))
        .toList();
  }

  /**
   * Una prueba para un intento: de cada parte, una de sus versiones; de un banco, {@code pick}
   * preguntas; y las opciones barajadas. Todo sale de {@code seed}: con la misma semilla, el mismo
   * examen (al recargar no cambia a mitad); otra semilla, otro examen.
   */
  @GetMapping("/api/mock-exams/{exam}/{paper}")
  public PaperView paper(
      @PathVariable String exam,
      @PathVariable String paper,
      @RequestParam(required = false) Long seed) {
    Paper found = catalog.paper(exam, paper);
    // Random con semillas seguidas (1, 2, 3...) da casi el mismo primer número: SplittableRandom
    // las mezcla antes.
    Random random =
        new Random(seed == null ? new Random().nextLong() : new SplittableRandom(seed).nextLong());
    return new PaperView(
        found.id(),
        found.title(),
        found.minutes(),
        catalog.exam(exam).passMarkOrDefault(),
        catalog.exam(exam).levels() == null ? List.of() : catalog.exam(exam).levels(),
        found.parts().stream().map(slot -> view(slot, random)).toList());
  }

  private static PartView view(Part slot, Random random) {
    List<Part> versions = slot.versions();
    Part part = versions.get(random.nextInt(versions.size()));
    List<Item> items = part.items();
    if (part.pick() != null) {
      List<Item> bank = new ArrayList<>(items);
      Collections.shuffle(bank, random);
      items = bank.subList(0, part.pick());
    }
    return view(part, items, random);
  }

  /** Una parte con esas preguntas; sin {@code random}, las opciones van en su orden. */
  private static PartView view(Part part, List<Item> items, Random random) {
    return new PartView(
        part.id(),
        part.title(),
        part.instructions(),
        part.passage(),
        part.choices(),
        part.audio(),
        items.stream()
            .map(item ->
                new ItemView(
                    item.id(),
                    item.type(),
                    item.prompt(),
                    random == null || part.fixedOptions()
                        ? item.options()
                        : shuffled(item.options(), random),
                    item.writing(),
                    item.audio(),
                    item.keyword(),
                    item.sentence(),
                    item.marks()))
            .toList());
  }

  private static List<String> shuffled(List<String> options, Random random) {
    if (options == null) {
      return null;
    }
    List<String> copy = new ArrayList<>(options);
    Collections.shuffle(copy, random);
    return copy;
  }

  /** Una parte con nota: sin Writing, que se compara con el modelo. */
  private static boolean scored(Part part) {
    return part.items().stream().noneMatch(item -> item.type() == ItemType.WRITING);
  }

  /**
   * Corrige las preguntas de una parte que manda el navegador: todas las que salieron (vacías si no
   * se contestaron), o solo las que se repasan. Las falladas se guardan para repasarlas; las
   * acertadas que estaban guardadas se alejan.
   */
  @PostMapping("/api/mock-exams/{exam}/{paper}/{part}/check")
  @Transactional
  public List<ItemResult> check(
      @PathVariable String exam,
      @PathVariable String paper,
      @PathVariable String part,
      @Valid @RequestBody CheckRequest request,
      @AuthenticationPrincipal Jwt token) {
    Part found = catalog.part(exam, paper, part);
    if (found.pick() != null && request.answers().size() > found.pick()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Too many answers for this part");
    }
    List<ItemResult> graded =
        found.items().stream()
            .filter(item -> item.type() != ItemType.WRITING)
            .filter(item -> request.answers().containsKey(item.id()))
            .map(item -> grade(item, request.answers().get(item.id())))
            .toList();
    remember(CurrentUser.id(token), exam, paper, graded);
    logMistakes(CurrentUser.id(token), exam, paper, found, request.answers(), graded);
    return graded;
  }

  /** Lo fallado va también a la tabla de fallos de todo, con la pregunta y lo que se escribió. */
  private void logMistakes(
      UUID userId,
      String exam,
      String paper,
      Part part,
      Map<String, String> answers,
      List<ItemResult> graded) {
    String title = catalog.exam(exam).title() + " · " + catalog.paper(exam, paper).title();
    for (ItemResult result : graded) {
      if (result.correct()) {
        allMistakes.right(userId, Source.EXAM, exam + "/" + paper, result.id());
        continue;
      }
      Item item =
          part.items().stream().filter(it -> it.id().equals(result.id())).findFirst().orElseThrow();
      String given = answers.get(result.id());
      allMistakes.wrong(
          userId,
          Source.EXAM,
          exam + "/" + paper,
          title,
          result.id(),
          firstNonBlank(item.sentence(), item.prompt(), part.title()),
          given == null || given.isBlank() ? "(no answer)" : given,
          result.answer());
    }
  }

  private static String firstNonBlank(String... texts) {
    for (String text : texts) {
      if (text != null && !text.isBlank()) {
        return text;
      }
    }
    return "";
  }

  /** Las preguntas falladas que toca repasar hoy, agrupadas por parte. */
  @GetMapping("/api/mock-exams/mistakes")
  @Transactional
  public List<ReviewPart> mistakes(@AuthenticationPrincipal Jwt token) {
    Map<String, List<Item>> itemsByPart = new LinkedHashMap<>();
    Map<String, Part> parts = new HashMap<>();
    Map<String, MockExamMistake> firstOfPart = new HashMap<>();
    for (MockExamMistake mistake :
        mistakes.findByUserIdAndNextReviewAtBeforeOrderByExamIdAscPaperIdAsc(
            CurrentUser.id(token), Instant.now())) {
      Optional<Part> part =
          catalog.partOfItem(mistake.examId(), mistake.paperId(), mistake.itemId());
      if (part.isEmpty()) {
        // La pregunta ya no existe (el contenido cambió): no se puede repasar.
        mistakes.delete(mistake);
        continue;
      }
      String key = mistake.examId() + "/" + mistake.paperId() + "/" + part.get().id();
      parts.put(key, part.get());
      firstOfPart.putIfAbsent(key, mistake);
      itemsByPart
          .computeIfAbsent(key, ignored -> new ArrayList<>())
          .add(
              part.get().items().stream()
                  .filter(item -> item.id().equals(mistake.itemId()))
                  .findFirst()
                  .orElseThrow());
    }
    return itemsByPart.entrySet().stream()
        .map(entry -> {
          MockExamMistake first = firstOfPart.get(entry.getKey());
          MockExam exam = catalog.exam(first.examId());
          Paper paper = catalog.paper(first.examId(), first.paperId());
          return new ReviewPart(
              exam.id(),
              exam.title(),
              paper.id(),
              paper.title(),
              view(parts.get(entry.getKey()), entry.getValue(), null));
        })
        .toList();
  }

  private void remember(UUID userId, String exam, String paper, List<ItemResult> graded) {
    Map<String, MockExamMistake> saved = new HashMap<>();
    mistakes
        .findByUserIdAndExamIdAndPaperIdAndItemIdIn(
            userId, exam, paper, graded.stream().map(ItemResult::id).toList())
        .forEach(mistake -> saved.put(mistake.itemId(), mistake));
    for (ItemResult result : graded) {
      MockExamMistake mistake = saved.get(result.id());
      if (!result.correct()) {
        if (mistake == null) {
          mistakes.save(
              new MockExamMistake(users.getReferenceById(userId), exam, paper, result.id()));
        } else {
          mistake.failed();
        }
      } else if (mistake != null && mistake.answered()) {
        mistakes.delete(mistake);
      }
    }
  }

  private static ItemResult grade(Item item, String answer) {
    boolean correct = item.accepts(answer);
    return new ItemResult(
        item.id(),
        correct,
        item.answers().getFirst(),
        item.explanation(),
        item.explanationEn() == null ? item.explanation() : item.explanationEn(),
        correct ? item.marks() : 0);
  }
}
