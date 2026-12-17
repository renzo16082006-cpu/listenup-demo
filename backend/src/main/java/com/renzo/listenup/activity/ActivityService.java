package com.renzo.listenup.activity;

import com.renzo.listenup.user.UserRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Apunta la práctica que no es un dictado (gramática, tarjetas, sonidos) para que cuente en la
 * racha, el calendario y el XP.
 */
@Service
@Transactional
public class ActivityService {

  /**
   * El juego de sonidos se corrige en el navegador (el servidor no sabe qué sonó), así que sus
   * aciertos dan XP solo hasta este número al día: falsearlos no compensa.
   */
  static final int SOUND_XP_PER_DAY = 10;

  private final ActivityRepository activities;
  private final UserRepository users;

  public ActivityService(ActivityRepository activities, UserRepository users) {
    this.activities = activities;
    this.users = users;
  }

  /** Una ronda de gramática corregida en el servidor: 1 XP por acierto. */
  public void grammarRound(UUID userId, int correct) {
    record(userId, Activity.Kind.GRAMMAR, correct);
  }

  /** Una tarjeta que tocaba repasar, se supiera o no: 1 XP. */
  public void cardReviewed(UUID userId) {
    record(userId, Activity.Kind.CARDS, 1);
  }

  /** Un acierto en el juego de sonidos: 1 XP, hasta {@value #SOUND_XP_PER_DAY} al día. */
  public void soundRight(UUID userId) {
    Instant dayAgo = Instant.now().minus(Duration.ofDays(1));
    long today =
        activities.countByUserIdAndKindAndCreatedAtAfter(userId, Activity.Kind.SOUNDS, dayAgo);
    record(userId, Activity.Kind.SOUNDS, today < SOUND_XP_PER_DAY ? 1 : 0);
  }

  /** Un examen terminado: cuenta como práctica del día, sin XP. */
  public void examTaken(UUID userId) {
    record(userId, Activity.Kind.EXAM, 0);
  }

  private void record(UUID userId, Activity.Kind kind, int xp) {
    activities.save(new Activity(users.getReferenceById(userId), kind, xp));
  }
}
