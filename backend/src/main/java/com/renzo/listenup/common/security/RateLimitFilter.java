package com.renzo.listenup.common.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.function.Function;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Limita cuántas peticiones puede hacer cada IP, en una ventana de tiempo, a las rutas que empiezan
 * por un prefijo. Se usa en {@code /api/auth/} (frena la fuerza bruta contra el login), en {@code
 * /api/auth/guest} (cuántos invitados crea una IP por hora) y en {@code /api/dictionary/} (que
 * nadie use nuestra API para vaciar el diccionario externo). Al pasarse responde 429 con formato
 * ProblemDetail.
 */
class RateLimitFilter extends OncePerRequestFilter {

  static final long ONE_MINUTE = 60_000;
  static final long ONE_HOUR = 60 * ONE_MINUTE;

  private final String pathPrefix;
  private final FixedWindowRateLimiter limiter;
  private final String body;
  private final Function<HttpServletRequest, String> keyOf;
  private final String name;

  RateLimitFilter(String pathPrefix, int requestsPerMinute) {
    this(
        pathPrefix,
        requestsPerMinute,
        ONE_MINUTE,
        "Too many requests. Please wait a minute and try again.");
  }

  /** {@code detail} va tal cual en el JSON: sin comillas ni barras. */
  RateLimitFilter(String pathPrefix, int limit, long windowMillis, String detail) {
    this(pathPrefix, limit, windowMillis, detail, HttpServletRequest::getRemoteAddr, "ip");
  }

  private RateLimitFilter(
      String pathPrefix,
      int limit,
      long windowMillis,
      String detail,
      Function<HttpServletRequest, String> keyOf,
      String name) {
    this.pathPrefix = pathPrefix;
    this.limiter = new FixedWindowRateLimiter(limit, windowMillis);
    this.body = "{\"title\":\"Too Many Requests\",\"status\":429,\"detail\":\"" + detail + "\"}";
    this.keyOf = keyOf;
    this.name = name;
  }

  /**
   * Límite para todos a la vez, sin mirar la IP. Sirve de tope aunque alguien use muchas IPs, y no
   * depende de qué IP vea el servidor detrás de un proxy.
   */
  static RateLimitFilter global(String pathPrefix, int limit, long windowMillis, String detail) {
    return new RateLimitFilter(pathPrefix, limit, windowMillis, detail, request -> "all", "all");
  }

  /**
   * Cada filtro marca la petición con su propio nombre. Si no, OncePerRequestFilter usa el de la
   * clase y, en {@code /api/auth/guest}, el filtro de invitados creería que ya ha pasado porque
   * antes ha pasado el de {@code /api/auth/}.
   */
  @Override
  protected String getAlreadyFilteredAttributeName() {
    return RateLimitFilter.class.getName() + ":" + pathPrefix + ":" + name + ".FILTERED";
  }

  @Override
  protected boolean shouldNotFilter(HttpServletRequest request) {
    return !request.getRequestURI().startsWith(pathPrefix);
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    // Detrás de nginx, getRemoteAddr ya es la IP real (server.forward-headers-strategy).
    if (limiter.tryAcquire(keyOf.apply(request), System.currentTimeMillis())) {
      chain.doFilter(request, response);
      return;
    }
    response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
    response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
    response.getWriter().write(body);
  }
}
