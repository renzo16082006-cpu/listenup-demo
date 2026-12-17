package com.renzo.listenup.vocabulary;

import com.renzo.listenup.clip.Clip;
import com.renzo.listenup.review.Leitner;
import com.renzo.listenup.user.User;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;

/** Una palabra que el usuario ha guardado en "My words". */
@Entity
@Table(name = "vocabulary")
class VocabularyEntry {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id")
  private User user;

  private String word;
  private String translation;
  private String exampleSentence;

  /** Clip donde apareció la palabra; puede no haberlo. */
  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "clip_id")
  private Clip clip;

  private Instant createdAt;

  /** Caja Leitner de la tarjeta (1 a 5). */
  private int box = Leitner.FIRST_BOX;

  /** Cuándo vuelve a tocar la tarjeta; {@code null} = ya (o nunca, si está aprendida). */
  private Instant nextReviewAt;

  /** Constructor vacío que necesita JPA. */
  protected VocabularyEntry() {}

  VocabularyEntry(User user, String word, String translation, String exampleSentence, Clip clip) {
    this.user = user;
    this.word = word;
    this.translation = translation;
    this.exampleSentence = exampleSentence;
    this.clip = clip;
  }

  @PrePersist
  void onCreate() {
    createdAt = Instant.now();
  }

  Long getId() {
    return id;
  }

  int getBox() {
    return box;
  }

  Instant getNextReviewAt() {
    return nextReviewAt;
  }

  /**
   * Repasar la tarjeta: si la sabía sube de caja y tarda más en volver; si no, a la caja 1. Una que
   * aún no toca se queda como está: si no, cuatro "la sé" seguidos la darían por aprendida.
   *
   * @return si se ha repasado de verdad (si tocaba)
   */
  boolean review(boolean known, Instant now) {
    if (nextReviewAt != null && nextReviewAt.isAfter(now)) {
      return false;
    }
    box = Leitner.nextBox(box, known);
    nextReviewAt = Leitner.nextReview(box, now);
    return true;
  }

  String getWord() {
    return word;
  }

  String getTranslation() {
    return translation;
  }

  String getExampleSentence() {
    return exampleSentence;
  }

  Long getClipId() {
    return clip == null ? null : clip.getId();
  }

  Instant getCreatedAt() {
    return createdAt;
  }
}
