package com.renzo.listenup.review;

import com.renzo.listenup.clip.Clip;
import com.renzo.listenup.user.User;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;

/** Un clip en el repaso espaciado de un usuario: en qué caja está y cuándo toca repasarlo. */
@Entity
@Table(name = "review_items")
class ReviewItem {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id")
  private User user;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "clip_id")
  private Clip clip;

  private int box;

  /** {@code null} cuando el clip está aprendido (caja 5). */
  private Instant nextReviewAt;

  /** Constructor vacío que necesita JPA. */
  protected ReviewItem() {}

  ReviewItem(User user, Clip clip) {
    this.user = user;
    this.clip = clip;
  }

  /** Aplica el resultado de un intento. Solo un acierto en la fecha de repaso sube de caja. */
  void record(boolean passed, Instant now) {
    if (passed && !isDue(now)) {
      return;
    }
    box = Leitner.nextBox(box, passed);
    nextReviewAt = Leitner.nextReview(box, now);
  }

  boolean isDue(Instant now) {
    return nextReviewAt != null && !nextReviewAt.isAfter(now);
  }

  Long getClipId() {
    return clip.getId();
  }
}
