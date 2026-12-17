package com.renzo.listenup.activity;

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
import jakarta.persistence.Table;
import java.time.Instant;

/** Algo practicado que no es un dictado, con el XP que dio. */
@Entity
@Table(name = "activities")
public class Activity {

  /** De dónde viene el XP. */
  public enum Kind {
    GRAMMAR,
    CARDS,
    SOUNDS,
    EXAM
  }

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id")
  private User user;

  @Enumerated(EnumType.STRING)
  private Kind kind;

  private int xp;
  private Instant createdAt;

  /** Constructor vacío que necesita JPA. */
  protected Activity() {}

  Activity(User user, Kind kind, int xp) {
    this.user = user;
    this.kind = kind;
    this.xp = xp;
  }

  @PrePersist
  void onCreate() {
    createdAt = Instant.now();
  }
}
