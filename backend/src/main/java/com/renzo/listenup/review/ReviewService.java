package com.renzo.listenup.review;

import com.renzo.listenup.clip.Clip;
import com.renzo.listenup.clip.ClipResponse;
import com.renzo.listenup.clip.ClipService;
import com.renzo.listenup.user.User;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Repaso espaciado: decide qué clips vuelven y cuándo (ver {@link Leitner}). */
@Service
@Transactional
public class ReviewService {

  private final ReviewItemRepository items;
  private final ClipService clips;

  public ReviewService(ReviewItemRepository items, ClipService clips) {
    this.items = items;
    this.clips = clips;
  }

  /**
   * Anota el resultado de un intento. Un fallo mete el clip en el repaso (o lo devuelve a la caja
   * 1); un acierto solo cuenta si el clip ya estaba en el repaso y le tocaba.
   */
  public void record(User user, Clip clip, boolean passed) {
    ReviewItem item = items.findByUserIdAndClipId(user.getId(), clip.getId()).orElse(null);
    if (item == null && passed) {
      return;
    }
    if (item == null) {
      item = new ReviewItem(user, clip);
    }
    item.record(passed, Instant.now());
    items.save(item);
  }

  /** Clips que toca repasar ahora, empezando por los que llevan más tiempo esperando. */
  @Transactional(readOnly = true)
  public List<ClipResponse> dueNow(UUID userId) {
    return items
        .findByUserIdAndNextReviewAtLessThanEqualOrderByNextReviewAtAsc(userId, Instant.now())
        .stream()
        .map(item -> clips.get(item.getClipId()))
        .toList();
  }
}
