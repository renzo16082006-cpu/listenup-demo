package com.renzo.listenup.common.security;

import java.util.UUID;
import org.springframework.security.oauth2.jwt.Jwt;

/** Lee el id del usuario del access token ({@code sub}). */
public final class CurrentUser {

  private CurrentUser() {}

  /** Devuelve {@code null} si la petición viene de un invitado (sin token). */
  public static UUID idOrNull(Jwt token) {
    return token == null ? null : UUID.fromString(token.getSubject());
  }

  public static UUID id(Jwt token) {
    return UUID.fromString(token.getSubject());
  }
}
