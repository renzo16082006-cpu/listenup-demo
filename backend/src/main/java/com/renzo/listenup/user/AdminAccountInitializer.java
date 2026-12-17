package com.renzo.listenup.user;

import com.renzo.listenup.common.security.AdminProperties;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * El usuario ADMIN sale de ADMIN_EMAIL y ADMIN_PASSWORD: al arrancar se crea si no existe y, si ya
 * existe con otra contraseña, se le pone la de ADMIN_PASSWORD y se cierran sus sesiones. Así,
 * cambiar la variable en Render cambia de verdad la contraseña. Sin las dos variables, no hace
 * nada.
 */
@Component
public class AdminAccountInitializer implements ApplicationRunner {

  private final AdminProperties admin;
  private final UserRepository users;
  private final PasswordEncoder encoder;

  public AdminAccountInitializer(
      AdminProperties admin, UserRepository users, PasswordEncoder encoder) {
    this.admin = admin;
    this.users = users;
    this.encoder = encoder;
  }

  @Override
  @Transactional
  public void run(ApplicationArguments args) {
    if (!admin.isConfigured()) {
      return;
    }
    String email = User.normalizeEmail(admin.email());
    users
        .findByEmail(email)
        .ifPresentOrElse(
            existing -> {
              if (!encoder.matches(admin.password(), existing.getPasswordHash())) {
                existing.changePassword(encoder.encode(admin.password()));
                users.deleteRefreshTokens(existing.getId());
              }
            },
            () ->
                users.save(new User(email, encoder.encode(admin.password()), "Admin", Role.ADMIN)));
  }
}
