package com.renzo.listenup.grammar;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.renzo.listenup.common.error.NotFoundException;
import com.renzo.listenup.grammar.GrammarTopic.Difficulty;
import com.renzo.listenup.grammar.GrammarTopic.Exercise;
import com.renzo.listenup.grammar.GrammarTopic.ExerciseType;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;

/**
 * Los temas de gramática, cargados una vez al arrancar desde {@code grammar/topics.json}. Si el
 * archivo tiene un error (un ejercicio sin respuesta, una respuesta que no está entre las
 * opciones), la aplicación no arranca: mejor enterarse al desplegar que cuando un usuario lo
 * encuentra.
 */
@Component
public class GrammarCatalog {

  static final String GAP = "___";

  private final List<GrammarTopic> topics;

  @Autowired
  public GrammarCatalog(ObjectMapper objectMapper) throws IOException {
    this(objectMapper, new ClassPathResource("grammar/topics.json"));
  }

  GrammarCatalog(ObjectMapper objectMapper, Resource file) throws IOException {
    try (InputStream input = file.getInputStream()) {
      this.topics = List.of(objectMapper.readValue(input, GrammarTopic[].class));
    }
    topics.forEach(GrammarCatalog::validate);
  }

  public List<GrammarTopic> all() {
    return topics;
  }

  public GrammarTopic get(String slug) {
    return topics.stream()
        .filter(topic -> topic.slug().equals(slug))
        .findFirst()
        .orElseThrow(() -> new NotFoundException("Grammar topic not found"));
  }

  private static void validate(GrammarTopic topic) {
    if (topic.group() == null || topic.group().isBlank()) {
      throw new IllegalStateException("Grammar topic without a group: " + topic.slug());
    }
    if (topic.exercises() == null || topic.exercises().isEmpty()) {
      throw new IllegalStateException("Grammar topic without exercises: " + topic.slug());
    }
    topic.exercises().forEach(exercise -> validate(topic, exercise));
    for (Difficulty level : Difficulty.values()) {
      if (topic.exercises().stream().noneMatch(exercise -> exercise.level() == level)) {
        throw new IllegalStateException(
            "Grammar topic without " + level + " exercises: " + topic.slug());
      }
    }
  }

  private static void validate(GrammarTopic topic, Exercise exercise) {
    String where = topic.slug() + ": " + exercise.sentence();
    boolean withGap =
        exercise.type() == ExerciseType.CHOICE || exercise.type() == ExerciseType.TYPE;
    if (withGap && !exercise.sentence().contains(GAP)) {
      throw new IllegalStateException("Exercise without a gap (" + GAP + "): " + where);
    }
    if (exercise.level() == null) {
      throw new IllegalStateException("Exercise without a level: " + where);
    }
    if (exercise.answers() == null || exercise.answers().isEmpty()) {
      throw new IllegalStateException("Exercise without answers: " + where);
    }
    // Si no, la API rechazaría la respuesta correcta por larga.
    if (exercise.answers().stream().anyMatch(a -> a.length() > Exercise.MAX_ANSWER_LENGTH)) {
      throw new IllegalStateException("An answer is too long to be sent: " + where);
    }
    if (exercise.type() == ExerciseType.ORDER
        && (exercise.options() == null
            || !Exercise.sortedWords(String.join(" ", exercise.options()))
                .equals(Exercise.sortedWords(exercise.answers().getFirst())))) {
      throw new IllegalStateException(
          "The answer does not use exactly the words to order: " + where);
    }
    if (exercise.type() == ExerciseType.ERROR
        && !Exercise.sortedWords(exercise.sentence())
            .contains(Exercise.normalize(exercise.answers().getFirst()))) {
      throw new IllegalStateException("The mistake is not a word of the sentence: " + where);
    }
    boolean choose = exercise.type() == ExerciseType.CHOICE || exercise.type() == ExerciseType.PICK;
    if (choose
        && (exercise.options() == null || !exercise.options().containsAll(exercise.answers()))) {
      throw new IllegalStateException("The answer is not one of the options: " + where);
    }
    int gaps = exercise.sentence().split(GAP, -1).length - 1;
    if (exercise.type() == ExerciseType.TYPE
        && exercise.answers().stream().anyMatch(answer -> Exercise.parts(answer).size() != gaps)) {
      throw new IllegalStateException("An answer does not fill every gap: " + where);
    }
    if (exercise.type() == ExerciseType.MATCH) {
      List<String> endings = Exercise.parts(exercise.answers().getFirst());
      if (exercise.options() == null
          || exercise.options().size() < 2
          || exercise.answers().size() != 1
          || endings.size() != exercise.options().size()
          || endings.stream().distinct().count() != endings.size()) {
        throw new IllegalStateException(
            "A match needs one different ending (|) for each beginning: " + where);
      }
    }
  }
}
