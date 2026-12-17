package com.renzo.listenup.auth;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuración de los tokens (bloque {@code app.jwt} de application.yml).
 *
 * @param secret clave HMAC para firmar los access tokens; al menos 32 bytes
 * @param accessTokenTtl vida del access token (15 min)
 * @param refreshTokenTtl vida del refresh token (7 días)
 * @param secureCookie si la cookie del refresh token solo viaja por HTTPS
 */
@ConfigurationProperties("app.jwt")
public record JwtProperties(
    String secret, Duration accessTokenTtl, Duration refreshTokenTtl, boolean secureCookie) {}
