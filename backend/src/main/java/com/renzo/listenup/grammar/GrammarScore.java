package com.renzo.listenup.grammar;

import com.renzo.listenup.grammar.GrammarTopic.Difficulty;
import com.renzo.listenup.user.User;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;

/** Mejor nota de un usuario en un paso de un nivel de un tema (aciertos sobre sus ejercicios). */
@Entity
@Table(name = "grammar_scores")
class GrammarScore {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id")
  private User user;

  private String topicSlug;

  @Enumerated(EnumType.STRING)
  private Difficulty difficulty;

  /** El paso dentro del nivel, desde 0 (Easy 1 es el 0). */
  private int step;

  private int bestCorrect;
  private int total;
  private Instant updatedAt;

  /** Constructor vacío que necesita JPA. */
  protected GrammarScore() {}

  GrammarScore(User user, String topicSlug, Difficulty difficulty, int step) {
    this.user = user;
    this.topicSlug = topicSlug;
    this.difficulty = difficulty;
    this.step = step;
  }

  /** Se queda con la mejor nota. Si la ronda cambia de tamaño, cuenta la nueva. */
  void record(int correct, int total) {
    this.bestCorrect = this.total == total ? Math.max(bestCorrect, correct) : correct;
    this.total = total;
  }

  @PrePersist
  @PreUpdate
  void touch() {
    updatedAt = Instant.now();
  }

  String getTopicSlug() {
    return topicSlug;
  }

  Difficulty getDifficulty() {
    return difficulty;
  }

  int getStep() {
    return step;
  }

  /** Aprobado: al menos {@value GrammarService#STEP_PASS} de los ejercicios bien. */
  boolean passed() {
    return total > 0 && bestCorrect >= GrammarService.STEP_PASS * total;
  }

  int getBestCorrect() {
    return bestCorrect;
  }

  int getTotal() {
    return total;
  }
}
