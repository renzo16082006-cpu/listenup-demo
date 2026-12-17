package com.renzo.listenup.mistake;

import com.renzo.listenup.mistake.Mistake.Source;
import com.renzo.listenup.user.UserRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Guarda los fallos del usuario en todas partes y lo que le toca repasar. */
@Service
public class MistakeService {

  /** Cuántos fallos enseña la página como mucho (los más recientes). */
  static final int LIST_LIMIT = 500;

  private final MistakeRepository mistakes;
  private final UserRepository users;

  public MistakeService(MistakeRepository mistakes, UserRepository users) {
    this.mistakes = mistakes;
    this.users = users;
  }

  /**
   * Un fallo: si ya existía suma una vez más y guarda lo último que escribió.
   *
   * @param topic tema, examen o escena (para agrupar)
   * @param item la pregunta o palabra dentro del tema (una fila por cada una)
   */
  @Transactional
  public void wrong(
      UUID userId,
      Source source,
      String topic,
      String topicTitle,
      String item,
      String prompt,
      String answer,
      String expected) {
    Mistake mistake =
        mistakes
            .findByUserIdAndSourceAndTopicAndItem(userId, source, topic, item)
            .orElseGet(() -> new Mistake(users.getReferenceById(userId), source, topic, item));
    mistake.wrong(topicTitle, prompt, answer, expected);
    mistakes.save(mistake);
  }

  /** Un acierto en algo que había fallado: lo aleja del repaso. Si no lo había fallado, nada. */
  @Transactional
  public void right(UUID userId, Source source, String topic, String item) {
    mistakes
        .findByUserIdAndSourceAndTopicAndItem(userId, source, topic, item)
        .ifPresent(Mistake::right);
  }

  /** Los fallos del usuario, los más recientes primero. */
  @Transactional(readOnly = true)
  public List<Mistake> recent(UUID userId) {
    return mistakes.findByUserIdOrderByLastWrongAtDesc(userId, PageRequest.of(0, LIST_LIMIT));
  }

  /**
   * Los fallos de gramática aún no aprendidos: los que toca repasar hoy o, con {@code all}, todos.
   */
  @Transactional(readOnly = true)
  public List<Mistake> grammarToReview(UUID userId, boolean all) {
    Instant now = Instant.now();
    return mistakes
        .findByUserIdAndSourceAndMasteredAtIsNullOrderByNextReviewAtAsc(userId, Source.GRAMMAR)
        .stream()
        .filter(mistake -> all || !mistake.getNextReviewAt().isAfter(now))
        .toList();
  }
}
