package com.renzo.listenup.mistake;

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
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.Instant;

/**
 * Algo que el usuario ha fallado: una pregunta de gramática o de examen, o una palabra del dictado.
 * Guarda lo último que escribió y cuántas veces lo ha fallado; los de gramática vuelven a
 * repasarse, cada vez más tarde si se aciertan.
 */
@Entity
@Table(name = "mistakes")
public class Mistake {

  /** De dónde viene el fallo. */
  public enum Source {
    GRAMMAR,
    EXAM,
    DICTATION
  }

  /** Días hasta el siguiente repaso según la caja: al fallar, 1; tras acertar, 3 y luego 7. */
  private static final int[] DAYS = {1, 3, 7};

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id")
  private User user;

  @Enumerated(EnumType.STRING)
  private Source source;

  private String topic;
  private String topicTitle;
  private String item;
  private String prompt;
  private String lastAnswer;
  private String expected;
  private int timesWrong;
  private int box;
  private Instant nextReviewAt;
  private Instant lastWrongAt;
  private Instant masteredAt;

  /** Constructor vacío que necesita JPA. */
  protected Mistake() {}

  Mistake(User user, Source source, String topic, String item) {
    this.user = user;
    this.source = source;
    this.topic = topic;
    this.item = item;
  }

  /** Fallado (otra vez): suma uno, guarda lo que escribió y vuelve mañana a la primera caja. */
  void wrong(String topicTitle, String prompt, String answer, String expected) {
    this.topicTitle = cut(topicTitle, 200);
    this.prompt = cut(prompt, 500);
    this.lastAnswer = cut(answer, 300);
    this.expected = cut(expected, 300);
    timesWrong++;
    box = 0;
    lastWrongAt = Instant.now();
    nextReviewAt = lastWrongAt.plus(Duration.ofDays(DAYS[0]));
    masteredAt = null;
  }

  /** Acertado: pasa a la caja siguiente; tras la última queda como aprendido. */
  void right() {
    if (masteredAt != null) {
      return;
    }
    box++;
    if (box >= DAYS.length) {
      masteredAt = Instant.now();
    } else {
      nextReviewAt = Instant.now().plus(Duration.ofDays(DAYS[box]));
    }
  }

  private static String cut(String text, int max) {
    String value = text == null ? "" : text.strip();
    return value.length() > max ? value.substring(0, max) : value;
  }

  public Long getId() {
    return id;
  }

  public Source getSource() {
    return source;
  }

  public String getTopic() {
    return topic;
  }

  public String getTopicTitle() {
    return topicTitle;
  }

  public String getItem() {
    return item;
  }

  public String getPrompt() {
    return prompt;
  }

  public String getLastAnswer() {
    return lastAnswer;
  }

  public String getExpected() {
    return expected;
  }

  public int getTimesWrong() {
    return timesWrong;
  }

  public Instant getNextReviewAt() {
    return nextReviewAt;
  }

  public Instant getLastWrongAt() {
    return lastWrongAt;
  }

  public Instant getMasteredAt() {
    return masteredAt;
  }
}
