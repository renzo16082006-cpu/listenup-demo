package com.renzo.listenup.attempt;

import com.renzo.listenup.checker.CheckResult;
import com.renzo.listenup.clip.Clip;
import com.renzo.listenup.user.User;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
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
import java.util.ArrayList;
import java.util.List;

/** Un intento de un usuario con un clip: cada "Check" o "Show answer" guarda uno. */
@Entity
@Table(name = "attempts")
public class Attempt {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id")
  private User user;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "clip_id")
  private Clip clip;

  private String userAnswer;
  private double accuracy;
  private boolean passed;
  private int hintsUsed;
  private int replays;
  private boolean answerShown;
  private int xp;
  private Instant createdAt;

  /** Palabras de la frase correcta que el usuario falló (para las estadísticas). */
  @ElementCollection
  @CollectionTable(name = "attempt_missed_words", joinColumns = @JoinColumn(name = "attempt_id"))
  @Column(name = "word")
  private List<String> missedWords = new ArrayList<>();

  /** Constructor vacío que necesita JPA. */
  protected Attempt() {}

  private Attempt(
      User user,
      Clip clip,
      String userAnswer,
      double accuracy,
      boolean passed,
      int hintsUsed,
      int replays,
      boolean answerShown,
      int xp,
      List<String> missedWords) {
    this.user = user;
    this.clip = clip;
    this.userAnswer = userAnswer;
    this.accuracy = accuracy;
    this.passed = passed;
    this.hintsUsed = hintsUsed;
    this.replays = replays;
    this.answerShown = answerShown;
    this.xp = xp;
    this.missedWords.addAll(missedWords);
  }

  /**
   * @param hintsUsed pistas pedidas más las partes reveladas (que cuenta el servidor)
   * @param missedWords palabras falladas, para "Words you miss most"
   */
  static Attempt checked(
      User user,
      Clip clip,
      CheckRequest request,
      int hintsUsed,
      CheckResult result,
      int xp,
      List<String> missedWords) {
    return new Attempt(
        user,
        clip,
        request.answer(),
        result.accuracy(),
        result.passed(),
        hintsUsed,
        request.replays(),
        false,
        xp,
        missedWords);
  }

  /** Pulsar "Show answer" cuenta como fallo. */
  static Attempt revealed(User user, Clip clip) {
    return new Attempt(user, clip, "", 0, false, 0, 0, true, 0, List.of());
  }

  @PrePersist
  void onCreate() {
    createdAt = Instant.now();
  }

  public Long getClipId() {
    return clip.getId();
  }

  public String getClipTitle() {
    return clip.getTitle();
  }

  public double getAccuracy() {
    return accuracy;
  }

  public boolean isPassed() {
    return passed;
  }

  public boolean isAnswerShown() {
    return answerShown;
  }

  public Instant getCreatedAt() {
    return createdAt;
  }
}
