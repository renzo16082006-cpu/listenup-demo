package com.renzo.listenup.mockexam;

import com.renzo.listenup.user.User;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.Instant;

/** Una pregunta de examen fallada que vuelve para repasarla, cada vez más tarde si se acierta. */
@Entity
@Table(name = "mock_exam_mistakes")
class MockExamMistake {

  /** Días hasta el siguiente repaso según la caja: al fallar, 1; tras acertar, 3 y luego 7. */
  private static final int[] DAYS = {1, 3, 7};

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id")
  private User user;

  private String examId;
  private String paperId;
  private String itemId;
  private int box;
  private Instant nextReviewAt;

  /** Constructor vacío que necesita JPA. */
  protected MockExamMistake() {}

  MockExamMistake(User user, String examId, String paperId, String itemId) {
    this.user = user;
    this.examId = examId;
    this.paperId = paperId;
    this.itemId = itemId;
    failed();
  }

  /** Fallada (otra vez): vuelve a la primera caja, mañana. */
  void failed() {
    box = 0;
    nextReviewAt = Instant.now().plus(Duration.ofDays(DAYS[0]));
  }

  /**
   * Acertada: pasa a la caja siguiente.
   *
   * @return {@code true} si ya se ha acertado bastantes veces y se puede borrar
   */
  boolean answered() {
    box++;
    if (box >= DAYS.length) {
      return true;
    }
    nextReviewAt = Instant.now().plus(Duration.ofDays(DAYS[box]));
    return false;
  }

  String examId() {
    return examId;
  }

  String paperId() {
    return paperId;
  }

  String itemId() {
    return itemId;
  }
}
