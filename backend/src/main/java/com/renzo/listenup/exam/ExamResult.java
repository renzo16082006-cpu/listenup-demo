package com.renzo.listenup.exam;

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

/** El resultado de un examen terminado. */
@Entity
@Table(name = "exam_results")
class ExamResult {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id")
  private User user;

  private double listeningScore;
  private int grammarRight;
  private int grammarTotal;
  private String estimatedLevel;
  private Instant createdAt;

  /** Constructor vacío que necesita JPA. */
  protected ExamResult() {}

  ExamResult(
      User user, double listeningScore, int grammarRight, int grammarTotal, String estimatedLevel) {
    this.user = user;
    this.listeningScore = listeningScore;
    this.grammarRight = grammarRight;
    this.grammarTotal = grammarTotal;
    this.estimatedLevel = estimatedLevel;
  }

  @PrePersist
  void onCreate() {
    createdAt = Instant.now();
  }

  ExamController.ResultView view() {
    return new ExamController.ResultView(
        listeningScore, grammarRight, grammarTotal, estimatedLevel, createdAt);
  }
}
