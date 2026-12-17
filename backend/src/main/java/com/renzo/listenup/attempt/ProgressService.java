package com.renzo.listenup.attempt;

import com.renzo.listenup.attempt.ProgressResponse.RecentAttempt;
import com.renzo.listenup.clip.ClipResponse;
import com.renzo.listenup.clip.ClipService;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Progreso del usuario y recomendación del siguiente clip, a partir de sus intentos. */
@Service
@Transactional(readOnly = true)
public class ProgressService {

  private final AttemptRepository attempts;
  private final ClipService clips;

  public ProgressService(AttemptRepository attempts, ClipService clips) {
    this.attempts = attempts;
    this.clips = clips;
  }

  public ProgressResponse progress(UUID userId) {
    return new ProgressResponse(
        attempts.countPassedClips(userId),
        attempts.countByUserId(userId),
        attempts.countByUserIdAndPassedTrue(userId),
        attempts.averageAccuracy(userId),
        attempts.findTop10ByUserIdOrderByCreatedAtDescIdDesc(userId).stream()
            .map(RecentAttempt::from)
            .toList());
  }

  /**
   * El clip que toca: dentro de una serie, el primero (por orden de escenas) que el usuario aún no
   * ha superado; sin serie ("Continue practicing"), el más fácil que aún no ha superado, para que
   * quien empieza no acabe en una escena B2.
   */
  public Optional<ClipResponse> nextClip(UUID userId, Long collectionId) {
    List<Long> next =
        collectionId == null
            ? attempts.findEasiestClipsNotPassed(userId, Limit.of(1))
            : attempts.findClipsNotPassed(userId, collectionId, Limit.of(1));
    return next.stream().findFirst().map(clips::get);
  }
}
