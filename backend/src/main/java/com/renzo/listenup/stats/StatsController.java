package com.renzo.listenup.stats;

import com.renzo.listenup.common.security.CurrentUser;
import com.renzo.listenup.stats.StatsCalculator.AttemptPoint;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Limit;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class StatsController {

  private static final int TOP_WORDS = 10;

  private final StatsRepository stats;

  public StatsController(StatsRepository stats) {
    this.stats = stats;
  }

  /**
   * @param timezone zona horaria del usuario (por ejemplo "Europe/Madrid"): decide dónde acaba un
   *     día para la racha y una semana para el gráfico
   */
  @GetMapping("/api/stats/me")
  @Transactional(readOnly = true)
  public StatsResponse stats(
      @RequestParam(defaultValue = "UTC") String timezone, @AuthenticationPrincipal Jwt token) {
    ZoneId zone = parseZone(timezone);
    UUID userId = CurrentUser.id(token);
    LocalDate today = LocalDate.now(zone);

    // Todo lo practicado: dictados y lo demás (gramática, tarjetas, sonidos).
    List<AttemptPoint> attempts = new ArrayList<>(stats.findAttemptPoints(userId));
    stats.findActivityPoints(userId).forEach(activity -> attempts.add(activity.toPoint()));
    Set<LocalDate> practiceDays =
        attempts.stream()
            .map(attempt -> attempt.createdAt().atZone(zone).toLocalDate())
            .collect(Collectors.toSet());

    return new StatsResponse(
        StatsCalculator.streak(practiceDays, today),
        attempts.stream().mapToLong(AttemptPoint::xp).sum(),
        stats.findMostMissedWords(userId, Limit.of(TOP_WORDS)),
        StatsCalculator.weeks(attempts, today, zone),
        StatsCalculator.longestStreak(practiceDays),
        StatsCalculator.days(attempts, today, zone),
        StatsCalculator.today(attempts, today, zone),
        attempts.stream()
            .filter(attempt -> attempt.createdAt().atZone(zone).toLocalDate().equals(today))
            .mapToLong(AttemptPoint::xp)
            .sum());
  }

  private static ZoneId parseZone(String timezone) {
    try {
      return ZoneId.of(timezone);
    } catch (DateTimeException exception) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown time zone: " + timezone);
    }
  }
}
