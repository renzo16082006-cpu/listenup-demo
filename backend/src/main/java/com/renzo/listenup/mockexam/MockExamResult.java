package com.renzo.listenup.mockexam;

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

/** La nota de una prueba de un examen de práctica. */
@Entity
@Table(name = "mock_exam_results")
class MockExamResult {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id")
  private User user;

  private String examId;
  private String paperId;
  private int correct;
  private int total;
  private Instant createdAt;

  /** Constructor vacío que necesita JPA. */
  protected MockExamResult() {}

  MockExamResult(User user, String examId, String paperId, int correct, int total) {
    this.user = user;
    this.examId = examId;
    this.paperId = paperId;
    this.correct = correct;
    this.total = total;
  }

  @PrePersist
  void onCreate() {
    createdAt = Instant.now();
  }

  MockExamController.ResultView view() {
    return new MockExamController.ResultView(id, examId, paperId, correct, total, createdAt);
  }
}
