package com.renzo.listenup.common.security;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Rate limiting sencillo por ventanas fijas: cada clave (una IP) puede hacer {@code limit}
 * peticiones por ventana; al empezar la ventana siguiente, el contador vuelve a cero.
 *
 * <p>ponytail: vive en memoria, así que solo vale para una instancia del backend; con varias haría
 * falta un almacén compartido (Redis, Bucket4j...).
 */
class FixedWindowRateLimiter {

  /** Por encima de este número de claves se borran las ventanas viejas, para no crecer sin fin. */
  private static final int CLEANUP_THRESHOLD = 10_000;

  private record Window(long start, int count) {}

  private final int limit;
  private final long windowMillis;
  private final Map<String, Window> windows = new ConcurrentHashMap<>();

  FixedWindowRateLimiter(int limit, long windowMillis) {
    this.limit = limit;
    this.windowMillis = windowMillis;
  }

  /** Devuelve {@code true} si la petición entra en el límite (y la cuenta). */
  boolean tryAcquire(String key, long nowMillis) {
    if (windows.size() > CLEANUP_THRESHOLD) {
      windows.values().removeIf(window -> nowMillis - window.start() >= windowMillis);
    }
    Window window =
        windows.compute(
            key,
            (ignored, current) ->
                current == null || nowMillis - current.start() >= windowMillis
                    ? new Window(nowMillis, 1)
                    : new Window(current.start(), current.count() + 1));
    return window.count() <= limit;
  }
}
