package com.renzo.listenup.mockexam;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.renzo.listenup.common.error.NotFoundException;
import com.renzo.listenup.mockexam.MockExam.Item;
import com.renzo.listenup.mockexam.MockExam.ItemType;
import com.renzo.listenup.mockexam.MockExam.Paper;
import com.renzo.listenup.mockexam.MockExam.Part;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;

/**
 * Los exámenes de práctica, cargados al arrancar desde {@code mock-exams/*.json}. Como con la
 * gramática, un error en el contenido (una respuesta que no está entre las opciones, una letra que
 * no existe) impide arrancar: mejor verlo al desplegar que en mitad de un examen.
 */
@Component
public class MockExamCatalog {

  private final List<MockExam> exams = new ArrayList<>();

  public MockExamCatalog(ObjectMapper objectMapper) throws IOException {
    Resource[] files =
        new PathMatchingResourcePatternResolver().getResources("classpath:mock-exams/*.json");
    for (Resource file : files) {
      try (InputStream input = file.getInputStream()) {
        MockExam exam = objectMapper.readValue(input, MockExam.class);
        validate(exam);
        exams.add(exam);
      }
    }
    exams.sort((a, b) -> a.id().compareTo(b.id()));
  }

  public List<MockExam> all() {
    return exams;
  }

  public MockExam exam(String examId) {
    return exams.stream()
        .filter(exam -> exam.id().equals(examId))
        .findFirst()
        .orElseThrow(() -> new NotFoundException("Exam paper not found"));
  }

  public Paper paper(String examId, String paperId) {
    return exam(examId).papers().stream()
        .filter(paper -> paper.id().equals(paperId))
        .findFirst()
        .orElseThrow(() -> new NotFoundException("Exam paper not found"));
  }

  /** El hueco de la segunda frase de una transformación. */
  static final String GAP = "____";

  /**
   * De 2 a 5 palabras, con la palabra clave sin cambiar. Como en Cambridge, una contracción cuenta
   * como dos ("didn't" = did not) y "needn't" lleva "need" sin cambiar.
   */
  static boolean isTransformation(String answer, String keyword) {
    List<String> words = List.of(answer.trim().toLowerCase(Locale.ROOT).split("\\s+"));
    long count = words.size() + answer.chars().filter(letter -> letter == '\'').count();
    String key = keyword.toLowerCase(Locale.ROOT);
    return count >= 2
        && count <= 5
        && words.stream().anyMatch(word -> word.equals(key) || word.equals(key + "n't"));
  }

  /**
   * Las versiones de una parte valen lo mismo (si no, la nota de un intento no se compararía con la
   * de otro), los ids de parte no se repiten y un banco ({@code pick}) tiene preguntas de sobra,
   * todas con los mismos puntos.
   */
  private static void validateVersions(MockExam exam, Paper paper) {
    Set<String> partIds = new HashSet<>();
    for (Part slot : paper.parts()) {
      String where = exam.id() + "/" + paper.id() + "/" + slot.id();
      for (Part version : slot.versions()) {
        if (!partIds.add(version.id())) {
          throw new IllegalStateException("Repeated part id: " + where + "/" + version.id());
        }
        boolean badPick =
            version.pick() != null
                && (version.pick() < 1
                    || version.pick() > version.items().size()
                    || version.items().stream()
                        .anyMatch(item -> item.marks() != version.items().getFirst().marks()));
        if (badPick
            || version.marks() != slot.marks()
            || version.questions() != slot.questions()
            || (version != slot && version.variants() != null)) {
          throw new IllegalStateException("Versions of a part must be worth the same: " + where);
        }
      }
    }
  }

  /** La parte (o la versión) que tiene esa pregunta, si el examen aún la tiene. */
  public Optional<Part> partOfItem(String examId, String paperId, String itemId) {
    return exams.stream()
        .filter(exam -> exam.id().equals(examId))
        .flatMap(exam -> exam.papers().stream())
        .filter(paper -> paper.id().equals(paperId))
        .flatMap(paper -> paper.parts().stream())
        .flatMap(slot -> slot.versions().stream())
        .filter(part -> part.items().stream().anyMatch(item -> item.id().equals(itemId)))
        .findFirst();
  }

  /** Busca una parte (o una de sus versiones) por su id. */
  public Part part(String examId, String paperId, String partId) {
    return paper(examId, paperId).parts().stream()
        .flatMap(slot -> slot.versions().stream())
        .filter(part -> part.id().equals(partId))
        .findFirst()
        .orElseThrow(() -> new NotFoundException("Exam part not found"));
  }

  static void validate(MockExam exam) {
    if (exam.passMarkOrDefault() <= 0 || exam.passMarkOrDefault() > 1) {
      throw new IllegalStateException("Pass mark must be between 0 and 1: " + exam.id());
    }
    Set<String> ids = new HashSet<>();
    for (Paper paper : exam.papers()) {
      validateVersions(exam, paper);
      for (Part part : paper.parts().stream().flatMap(slot -> slot.versions().stream()).toList()) {
        for (Item item : part.items()) {
          String where = exam.id() + "/" + paper.id() + "/" + item.id();
          if (!ids.add(paper.id() + "/" + item.id())) {
            throw new IllegalStateException("Repeated item id: " + where);
          }
          if (item.type() == ItemType.WRITING) {
            if (item.writing() == null || item.writing().model() == null) {
              throw new IllegalStateException("Writing task without a model: " + where);
            }
            continue;
          }
          if (item.answers() == null || item.answers().isEmpty() || item.explanation() == null) {
            throw new IllegalStateException("Item without answer or explanation: " + where);
          }
          boolean valid =
              switch (item.type()) {
                case CHOICE -> item.options() != null && item.options().containsAll(item.answers());
                case SHARED ->
                    part.choices() != null
                        && item.answers().stream()
                            .allMatch(letter ->
                                part.choices().stream()
                                    .anyMatch(choice -> choice.letter().equals(letter)));
                // Una palabra (open cloze) o una frase corta (Listening: "ten o'clock").
                case WORD ->
                    item.answers().stream()
                        .allMatch(answer -> answer.trim().split("\\s+").length <= 3);
                case TRANSFORMATION ->
                    item.keyword() != null
                        && item.sentence() != null
                        && item.sentence().contains(GAP)
                        && item.answers().stream()
                            .allMatch(answer -> isTransformation(answer, item.keyword()));
                case WRITING -> true;
              };
          if (!valid) {
            throw new IllegalStateException("Answer not among the options: " + where);
          }
          if (item.type() != ItemType.CHOICE && item.options() != null) {
            throw new IllegalStateException("Only CHOICE items have their own options: " + where);
          }
          if (item.marks() < 1
              || (item.keyword() != null && item.type() == ItemType.CHOICE)
              || (item.sentence() != null && item.type() != ItemType.TRANSFORMATION)) {
            throw new IllegalStateException("Wrong points, keyword or sentence: " + where);
          }
        }
      }
    }
  }
}
