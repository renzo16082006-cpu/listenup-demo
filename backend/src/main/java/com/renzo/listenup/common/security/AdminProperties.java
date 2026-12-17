package com.renzo.listenup.common.security;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.StringUtils;

/** Credenciales del ADMIN inicial, leídas de las variables ADMIN_EMAIL y ADMIN_PASSWORD. */
@ConfigurationProperties("app.admin")
public record AdminProperties(String email, String password) {

  /** Si falta alguna de las dos variables, no se crea ningún ADMIN. */
  public boolean isConfigured() {
    return StringUtils.hasText(email) && StringUtils.hasText(password);
  }
}
