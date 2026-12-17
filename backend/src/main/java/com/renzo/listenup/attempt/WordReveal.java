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

/** Una palabra que el usuario ha pedido con "Help with word" y aún no ha corregido. */
@Entity
@Table(name = "word_reveals")
class WordReveal {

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
  private int word;
  private Instant revealedAt;

  /** Constructor vacío que necesita JPA. */
  protected WordReveal() {}

  WordReveal(User user, Clip clip, int line, int word) {
    this.user = user;
    this.clip = clip;
    this.line = line;
    this.word = word;
  }

  @PrePersist
  void onCreate() {
    revealedAt = Instant.now();
  }
}
