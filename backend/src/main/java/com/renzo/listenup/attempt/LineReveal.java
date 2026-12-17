package com.renzo.listenup.attempt;

import com.renzo.listenup.clip.Clip;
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

/** Una parte de la escena que el usuario ha visto con "Show answer" y aún no ha corregido. */
@Entity
@Table(name = "line_reveals")
class LineReveal {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id")
  private User user;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "clip_id")
  private Clip clip;

  private int line;
  private Instant revealedAt;

  /** Constructor vacío que necesita JPA. */
  protected LineReveal() {}

  LineReveal(User user, Clip clip, int line) {
    this.user = user;
    this.clip = clip;
    this.line = line;
  }

  @PrePersist
  void onCreate() {
    revealedAt = Instant.now();
  }
}
