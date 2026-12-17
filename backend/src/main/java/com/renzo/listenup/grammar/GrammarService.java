package com.renzo.listenup.grammar;

import com.renzo.listenup.activity.ActivityService;
import com.renzo.listenup.common.error.NotFoundException;
import com.renzo.listenup.grammar.GrammarTopic.Difficulty;
import com.renzo.listenup.grammar.GrammarTopic.Exercise;
import com.renzo.listenup.grammar.GrammarTopic.ExerciseType;
import com.renzo.listenup.mistake.Mistake.Source;
import com.renzo.listenup.mistake.MistakeService;
import com.renzo.listenup.user.UserRepository;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Temas de gramática y sus niveles. Cada nivel se divide en pasos (Easy 1, Easy 2...): cada paso es
 * una ronda de {@value #STEP_SIZE} ejercicios al azar del banco del nivel (distinta cada vez) y hay
 * que aprobarla para abrir el siguiente; con todos los pasos de un nivel se abre el nivel
 * siguiente. Se guarda la mejor nota de cada usuario en cada paso.
 */
@Service
@Transactional
public class GrammarService {

  /** Ejercicios de cada ronda; un nivel tiene un paso por cada {@value} ejercicios de su banco. */
  static final int STEP_SIZE = 10;

  /** Nota mínima (sobre 1) para aprobar un paso: 8 de 10. */
  static final double STEP_PASS = 0.8;

  /** Un tema con sus tres niveles, de Easy a Hard. */
  public record TopicSummary(
      String slug, String group, String title, String summary, List<LevelSummary> levels) {}

  /**
   * @param exerciseCount ejercicios del banco de este nivel
   * @param steps los pasos del nivel, en orden
   */
  public record LevelSummary(Difficulty level, int exerciseCount, List<StepSummary> steps) {}

  /**
   * @param size ejercicios de cada ronda del paso
   * @param bestCorrect mejor número de aciertos, o {@code null} si es invitado o aún no lo ha hecho
   * @param total ejercicios de esa mejor nota ({@code null} sin nota)
   */
  public record StepSummary(int size, Integer bestCorrect, Integer total) {}

  /** La respuesta a un ejercicio de la ronda, por su posición en el tema. */
  public record RoundAnswer(int index, String answer) {}

  public record AttemptResult(int correct, int total, int bestCorrect) {}

  /**
   * Una ronda de un tema tal como la ve el navegador: sin respuestas ni explicaciones. Las reglas
   * van en español ({@code intro}) y en inglés ({@code introEn}); el navegador enseña las que elija
   * el usuario.
   */
  public record TopicView(
      String slug,
      String title,
      String summary,
      List<String> intro,
      List<String> introEn,
      Difficulty level,
      int step,
      int stepCount,
      List<ExerciseView> exercises) {}

  /**
   * @param index posición del ejercicio en el tema, para corregirlo con {@link #check}
   * @param options opciones para elegir, barajadas en cada petición ({@code null} si no hay); en
   *     {@code MATCH}, los principios en su orden
   * @param matches en {@code MATCH}, los finales barajados ({@code null} en los demás)
   */
  public record ExerciseView(
      int index, ExerciseType type, String sentence, List<String> options, List<String> matches) {}

  /**
   * @param answer la respuesta correcta (la primera de las válidas)
   */
  public record ExerciseCheck(
      boolean correct, String answer, String explanation, String explanationEn) {}

  /**
   * Un ejercicio suelto para el examen, sin respuesta. Con {@code slug} e {@code index} se corrige
   * con el mismo {@link #check} de los temas.
   */
  public record ExamExercise(
      String slug,
      String topicTitle,
      int index,
      ExerciseType type,
      String sentence,
      List<String> options,
      List<String> matches) {}

  private final GrammarCatalog catalog;
  private final GrammarScoreRepository scores;
  private final UserRepository users;
  private final ActivityService activities;
  private final MistakeService mistakes;

  public GrammarService(
      GrammarCatalog catalog,
      GrammarScoreRepository scores,
      UserRepository users,
      ActivityService activities,
      MistakeService mistakes) {
    this.catalog = catalog;
    this.scores = scores;
    this.users = users;
    this.activities = activities;
    this.mistakes = mistakes;
  }

  @Transactional(readOnly = true)
  public List<TopicSummary> topics(UUID userIdOrNull) {
    Map<String, GrammarScore> best =
        userIdOrNull == null
            ? Map.of()
            : scores.findByUserId(userIdOrNull).stream()
                .collect(
                    Collectors.toMap(
                        score -> key(score.getTopicSlug(), score.getDifficulty(), score.getStep()),
                        score -> score));
    return catalog.all().stream()
        .map(topic -> {
          List<LevelSummary> levels =
              Arrays.stream(Difficulty.values())
                  .map(level -> {
                    int size = roundSize(topic, level);
                    List<StepSummary> summaries =
                        IntStream.range(0, stepCount(topic, level))
                            .mapToObj(step -> {
                              GrammarScore score = best.get(key(topic.slug(), level, step));
                              return new StepSummary(
                                  size,
                                  score == null ? null : score.getBestCorrect(),
                                  score == null ? null : score.getTotal());
                            })
                            .toList();
                    return new LevelSummary(level, pool(topic, level).size(), summaries);
                  })
                  .toList();
          return new TopicSummary(
              topic.slug(), topic.group(), topic.title(), topic.summary(), levels);
        })
        .toList();
  }

  private static String key(String slug, Difficulty level, int step) {
    return slug + "#" + level + "#" + step;
  }

  /** Posiciones en el tema de los ejercicios de un nivel. */
  private static List<Integer> pool(GrammarTopic topic, Difficulty level) {
    return IntStream.range(0, topic.exercises().size())
        .filter(index -> topic.exercises().get(index).level() == level)
        .boxed()
        .toList();
  }

  /** Pasos del nivel: uno por cada {@link #STEP_SIZE} ejercicios del banco (al menos uno). */
  static int stepCount(GrammarTopic topic, Difficulty level) {
    return Math.max(1, Math.round(pool(topic, level).size() / (float) STEP_SIZE));
  }

  static int roundSize(GrammarTopic topic, Difficulty level) {
    return Math.min(STEP_SIZE, pool(topic, level).size());
  }

  private static void checkStep(GrammarTopic topic, Difficulty level, int step) {
    if (step < 0 || step >= stepCount(topic, level)) {
      throw new NotFoundException("Step not found");
    }
  }

  /**
   * Una ronda de un paso: ejercicios al azar del banco del nivel, primero los que no están en
   * {@code seen} (los que el navegador recuerda de las últimas rondas), así repetir un paso no trae
   * las mismas preguntas. Las respuestas no salen hasta contestar cada ejercicio: si llegaran con
   * la ronda, se podrían leer en el navegador y sacar la nota máxima.
   */
  public TopicView topic(String slug, Difficulty level, int step, Set<Integer> seen) {
    GrammarTopic topic = catalog.get(slug);
    checkStep(topic, level, step);
    List<Integer> fresh = new ArrayList<>(shuffled(pool(topic, level)));
    // Orden estable: primero los no vistos (ya barajados), después los vistos.
    fresh.sort((a, b) -> Boolean.compare(seen.contains(a), seen.contains(b)));
    List<Integer> picked = shuffled(fresh.subList(0, roundSize(topic, level)));
    List<ExerciseView> exercises =
        picked.stream()
            .map(index -> {
              Exercise exercise = topic.exercises().get(index);
              return new ExerciseView(
                  index,
                  exercise.type(),
                  exercise.sentence(),
                  options(exercise),
                  matches(exercise));
            })
            .toList();
    return new TopicView(
        topic.slug(),
        topic.title(),
        topic.summary(),
        topic.intro(),
        topic.introInEnglish(),
        level,
        step,
        stepCount(topic, level),
        exercises);
  }

  /**
   * Corrige un ejercicio y, ya contestado, enseña la respuesta y por qué. Lo fallado se guarda en
   * los fallos del usuario; acertar algo que había fallado lo aleja del repaso.
   */
  @Transactional
  public ExerciseCheck check(String slug, int index, String answer, UUID userId) {
    GrammarTopic topic = catalog.get(slug);
    List<Exercise> exercises = topic.exercises();
    if (index < 0 || index >= exercises.size()) {
      throw new NotFoundException("Exercise not found");
    }
    Exercise exercise = exercises.get(index);
    boolean correct = exercise.accepts(answer);
    String item = String.valueOf(index);
    if (correct) {
      mistakes.right(userId, Source.GRAMMAR, slug, item);
    } else {
      mistakes.wrong(
          userId,
          Source.GRAMMAR,
          slug,
          topic.title(),
          item,
          exercise.sentence(),
          answer == null || answer.isBlank() ? "(no answer)" : answer,
          exercise.answers().getFirst());
    }
    return new ExerciseCheck(
        correct,
        exercise.answers().getFirst(),
        exercise.explanation(),
        exercise.explanationInEnglish());
  }

  /** {@code count} ejercicios al azar de todos los temas y niveles (o todos, si no hay tantos). */
  public List<ExamExercise> randomExercises(int count) {
    return mixed(null, count);
  }

  /**
   * Una ronda mezclada: {@code count} ejercicios al azar de todos los temas de un bloque ("Basic",
   * "Intermediate"...) o de todos con {@code null}, de cualquier nivel.
   */
  public List<ExamExercise> mixed(String group, int count) {
    List<ExamExercise> all = new ArrayList<>();
    for (GrammarTopic topic : topicsOf(group)) {
      for (int index = 0; index < topic.exercises().size(); index++) {
        all.add(view(topic, index));
      }
    }
    Collections.shuffle(all);
    return List.copyOf(all.subList(0, Math.min(count, all.size())));
  }

  /**
   * Prueba de nivel de un bloque: dos ejercicios al azar de cada tema (uno Easy y uno Medium), en
   * el orden de los temas, para ver cuáles ya se dominan y cuáles hay que estudiar.
   */
  public List<ExamExercise> placement(String group) {
    List<ExamExercise> test = new ArrayList<>();
    for (GrammarTopic topic : topicsOf(group)) {
      for (Difficulty level : List.of(Difficulty.EASY, Difficulty.MEDIUM)) {
        List<Integer> pool = new ArrayList<>(pool(topic, level));
        Collections.shuffle(pool);
        pool.stream().findFirst().ifPresent(index -> test.add(view(topic, index)));
      }
    }
    return test;
  }

  /** Los ejercicios pedidos (tema e índice), saltándose los que ya no existen. */
  public List<ExamExercise> exercises(List<Map.Entry<String, Integer>> refs) {
    List<ExamExercise> found = new ArrayList<>();
    for (Map.Entry<String, Integer> ref : refs) {
      catalog.all().stream()
          .filter(topic -> topic.slug().equals(ref.getKey()))
          .findFirst()
          .filter(topic -> ref.getValue() >= 0 && ref.getValue() < topic.exercises().size())
          .ifPresent(topic -> found.add(view(topic, ref.getValue())));
    }
    return found;
  }

  private List<GrammarTopic> topicsOf(String group) {
    List<GrammarTopic> topics =
        catalog.all().stream()
            .filter(topic -> group == null || topic.group().equalsIgnoreCase(group))
            .toList();
    if (topics.isEmpty()) {
      throw new NotFoundException("Grammar block not found");
    }
    return topics;
  }

  private static ExamExercise view(GrammarTopic topic, int index) {
    Exercise exercise = topic.exercises().get(index);
    return new ExamExercise(
        topic.slug(),
        topic.title(),
        index,
        exercise.type(),
        exercise.sentence(),
        options(exercise),
        matches(exercise));
  }

  /** Las opciones barajadas, salvo los principios de {@code MATCH}: la respuesta sigue su orden. */
  private static List<String> options(Exercise exercise) {
    return exercise.type() == ExerciseType.MATCH
        ? exercise.options()
        : shuffled(exercise.options());
  }

  /** Los finales de {@code MATCH}, barajados; {@code null} en los demás tipos. */
  private static List<String> matches(Exercise exercise) {
    return exercise.type() == ExerciseType.MATCH
        ? shuffled(Exercise.parts(exercise.answers().getFirst()))
        : null;
  }

  /** En el JSON la respuesta suele ser la primera opción: sin barajar, se adivinaría. */
  private static <T> List<T> shuffled(List<T> items) {
    if (items == null) {
      return null;
    }
    List<T> copy = new ArrayList<>(items);
    Collections.shuffle(copy);
    return copy;
  }

  /**
   * Corrige en el servidor las respuestas de un paso (la nota no la decide el navegador) y guarda
   * la mejor de ese paso.
   *
   * @param answers una por ejercicio de la ronda, cada uno distinto y del nivel ({@code null} o
   *     vacía = sin contestar)
   */
  public AttemptResult submit(
      UUID userId, String slug, Difficulty level, int step, List<RoundAnswer> answers) {
    GrammarTopic topic = catalog.get(slug);
    checkStep(topic, level, step);
    if (!unlocked(userId, topic, level, step)) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Pass the previous step to unlock this one");
    }
    List<Integer> pool = pool(topic, level);
    int roundSize = roundSize(topic, level);
    boolean validRound =
        answers.size() == roundSize
            && answers.stream().allMatch(answer -> pool.contains(answer.index()))
            && answers.stream().map(RoundAnswer::index).distinct().count() == roundSize;
    if (!validRound) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST,
          "Send one answer for each of the " + roundSize + " exercises of the round");
    }
    int correct =
        (int)
            answers.stream()
                .filter(answer -> topic.exercises().get(answer.index()).accepts(answer.answer()))
                .count();
    GrammarScore score =
        scores
            .findByUserIdAndTopicSlugAndDifficultyAndStep(userId, slug, level, step)
            .orElseGet(() -> new GrammarScore(users.getReferenceById(userId), slug, level, step));
    score.record(correct, roundSize);
    scores.save(score);
    activities.grammarRound(userId, correct);
    return new AttemptResult(correct, roundSize, score.getBestCorrect());
  }

  /**
   * Easy 1 siempre está abierto; cada paso, con el anterior aprobado; el primer paso de un nivel,
   * con todos los del nivel anterior aprobados. La misma regla que enseña el navegador, aquí para
   * que no se pueda saltar.
   */
  private boolean unlocked(UUID userId, GrammarTopic topic, Difficulty level, int step) {
    if (step > 0) {
      return passed(userId, topic.slug(), level, Set.of(step - 1));
    }
    if (level.ordinal() == 0) {
      return true;
    }
    Difficulty previous = Difficulty.values()[level.ordinal() - 1];
    Set<Integer> all =
        IntStream.range(0, stepCount(topic, previous)).boxed().collect(Collectors.toSet());
    return passed(userId, topic.slug(), previous, all);
  }

  /** Si tiene aprobados todos esos pasos del nivel. */
  private boolean passed(UUID userId, String slug, Difficulty level, Set<Integer> steps) {
    Set<Integer> done =
        scores.findByUserIdAndTopicSlugAndDifficulty(userId, slug, level).stream()
            .filter(GrammarScore::passed)
            .map(GrammarScore::getStep)
            .collect(Collectors.toSet());
    return done.containsAll(steps);
  }
}
