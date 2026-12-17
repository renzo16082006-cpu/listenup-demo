package com.renzo.listenup.user;

import java.time.Duration;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Borra los invitados que tienen más de {@code app.guest.ttl} (24 horas), con todos sus datos. Se
 * ejecuta al arrancar y luego cada {@code app.guest.cleanup-interval}.
 */
@Component
public class GuestCleanup {

  private static final Logger log = LoggerFactory.getLogger(GuestCleanup.class);

  private final UserRepository users;
  private final Duration ttl;

  public GuestCleanup(UserRepository users, @Value("${app.guest.ttl}") Duration ttl) {
    this.users = users;
    this.ttl = ttl;
  }

  @Scheduled(fixedDelayString = "${app.guest.cleanup-interval}")
  @Transactional
  public int deleteExpiredGuests() {
    Instant cutoff = Instant.now().minus(ttl);
    int deleted = users.deleteGuestsCreatedBefore(cutoff);
    if (deleted > 0) {
      log.info("Deleted {} expired guest accounts", deleted);
    }
    return deleted;
  }
}
