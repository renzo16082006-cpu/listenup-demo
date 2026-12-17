package com.renzo.listenup.user;

import java.util.UUID;

/**
 * Datos públicos de un usuario: nunca incluye el hash de la contraseña. {@code guest}: cuenta
 * temporal de invitado (el frontend avisa de que se borra a las 24 horas).
 */
public record UserResponse(UUID id, String email, String displayName, Role role, boolean guest) {

  public static UserResponse from(User user) {
    return new UserResponse(
        user.getId(), user.getEmail(), user.getDisplayName(), user.getRole(), user.isGuest());
  }
}
