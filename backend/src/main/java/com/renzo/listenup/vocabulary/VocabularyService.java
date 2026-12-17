package com.renzo.listenup.vocabulary;

import com.renzo.listenup.activity.ActivityService;
import com.renzo.listenup.clip.Clip;
import com.renzo.listenup.clip.ClipRepository;
import com.renzo.listenup.common.error.ConflictException;
import com.renzo.listenup.common.error.NotFoundException;
import com.renzo.listenup.user.UserRepository;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

/** Vocabulario personal ("My words"). Cada usuario solo ve y borra sus propias palabras. */
@Service
@Transactional
public class VocabularyService {

  private final VocabularyRepository vocabulary;
  private final UserRepository users;
  private final ClipRepository clips;
  private final ActivityService activities;
  private final int maxWords;

  public VocabularyService(
      VocabularyRepository vocabulary,
      UserRepository users,
      ClipRepository clips,
      ActivityService activities,
      @Value("${app.limits.words-per-user:500}") int maxWords) {
    this.vocabulary = vocabulary;
    this.users = users;
    this.clips = clips;
    this.activities = activities;
    this.maxWords = maxWords;
  }

  @Transactional(readOnly = true)
  public List<VocabularyResponse> list(UUID userId) {
    return vocabulary.findByUserIdOrderByCreatedAtDescIdDesc(userId).stream()
        .map(VocabularyResponse::from)
        .toList();
  }

  public VocabularyResponse add(UUID userId, VocabularyRequest request) {
    // Se guarda en minúsculas y con apóstrofo recto: "Don’t" y "don't" son la misma palabra.
    String word = request.word().trim().replace('’', '\'').toLowerCase(Locale.ROOT);
    if (vocabulary.existsByUserIdAndWord(userId, word)) {
      throw new ConflictException("This word is already in your list");
    }
    // Tope por usuario: sin él, un script podría llenar la base de datos con palabras inventadas.
    if (vocabulary.countByUserId(userId) >= maxWords) {
      throw new ConflictException("You can save up to " + maxWords + " words");
    }
    Clip clip =
        request.clipId() == null
            ? null
            : clips
                .findById(request.clipId())
                .orElseThrow(() -> new NotFoundException("Clip not found"));
    String example =
        StringUtils.hasText(request.exampleSentence()) ? request.exampleSentence().trim() : null;
    VocabularyEntry entry =
        new VocabularyEntry(
            users.getReferenceById(userId), word, request.translation().trim(), example, clip);
    return VocabularyResponse.from(vocabulary.save(entry));
  }

  /** Tarjetas que tocan repasar hoy (ver {@link VocabularyRepository#findDue}). */
  @Transactional(readOnly = true)
  public List<VocabularyResponse> due(UUID userId) {
    return vocabulary.findDue(userId, Instant.now()).stream()
        .map(VocabularyResponse::from)
        .toList();
  }

  /**
   * Apunta si sabía la palabra (y da 1 XP si tocaba repasarla); una palabra de otro usuario
   * responde 404.
   */
  public VocabularyResponse review(UUID userId, long id, boolean known) {
    VocabularyEntry entry =
        vocabulary
            .findByIdAndUserId(id, userId)
            .orElseThrow(() -> new NotFoundException("Word not found"));
    if (entry.review(known, Instant.now())) {
      activities.cardReviewed(userId);
    }
    return VocabularyResponse.from(entry);
  }

  /** Borrar una palabra de otro usuario responde 404, igual que si no existiera. */
  public void delete(UUID userId, long id) {
    vocabulary.delete(
        vocabulary
            .findByIdAndUserId(id, userId)
            .orElseThrow(() -> new NotFoundException("Word not found")));
  }
}
