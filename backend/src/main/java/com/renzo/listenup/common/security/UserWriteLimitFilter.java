package com.renzo.listenup.common.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Limita cuánto puede guardar cada usuario (POST, PUT, PATCH y DELETE en {@code /api/}): unas pocas
 * peticiones por minuto y un tope al día. Va por usuario y no por IP, así que funciona igual detrás
 * de un proxy (Vercel) que ve a todos con la misma IP.
 *
 * <p>Sin él, un invitado con un script podría llenar la base de datos (el plan gratis de Neon es
 * pequeño). El ADMIN no tiene límite. Las peticiones sin sesión no se cuentan: sin usuario no se
 * guarda nada.
 */
class UserWriteLimitFilter extends OncePerRequestFilter {

  private static final Set<String> WRITE_METHODS = Set.of("POST", "PUT", "PATCH", "DELETE");
  private static final long ONE_DAY = 24 * RateLimitFilter.ONE_HOUR;

  private final FixedWindowRateLimiter perMinute;
  private final FixedWindowRateLimiter perDay;

  UserWriteLimitFilter(int writesPerMinute, int writesPerDay) {
    this.perMinute = new FixedWindowRateLimiter(writesPerMinute, RateLimitFilter.ONE_MINUTE);
    this.perDay = new FixedWindowRateLimiter(writesPerDay, ONE_DAY);
  }

  @Override
  protected boolean shouldNotFilter(HttpServletRequest request) {
    String path = request.getRequestURI();
    return !path.startsWith("/api/")
        || path.startsWith("/api/auth/")
        || !WRITE_METHODS.contains(request.getMethod());
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    Authentication auth = SecurityContextHolder.getContext().getAuthentication();
    if (!(auth instanceof JwtAuthenticationToken token) || isAdmin(token)) {
      chain.doFilter(request, response);
      return;
    }
    long now = System.currentTimeMillis();
    String user = token.getName();
    if (!perMinute.tryAcquire(user, now)) {
      reject(response, "You are going too fast. Please wait a minute and try again.");
      return;
    }
    if (!perDay.tryAcquire(user, now)) {
      reject(response, "You have reached the daily limit of this demo. Please come back tomorrow.");
      return;
    }
    chain.doFilter(request, response);
  }

  private static boolean isAdmin(JwtAuthenticationToken token) {
    return token.getAuthorities().stream()
        .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
  }

  private static void reject(HttpServletResponse response, String detail) throws IOException {
    response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
    response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
    response
        .getWriter()
        .write("{\"title\":\"Too Many Requests\",\"status\":429,\"detail\":\"" + detail + "\"}");
  }
}
