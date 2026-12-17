package com.renzo.listenup.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.renzo.listenup.common.security.AdminProperties;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

class AdminAccountInitializerTest {

  private final UserRepository users = mock(UserRepository.class);
  private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);

  @Test
  void changingAdminPasswordChangesTheExistingAccountAndClosesItsSessions() {
    User admin =
        new User("admin@example.test", encoder.encode("old-password"), "Admin", Role.ADMIN);
    when(users.findByEmail("admin@example.test")).thenReturn(Optional.of(admin));

    new AdminAccountInitializer(
            new AdminProperties("admin@example.test", "new-password"), users, encoder)
        .run(null);

    assertThat(encoder.matches("new-password", admin.getPasswordHash())).isTrue();
    verify(users).deleteRefreshTokens(admin.getId());
  }

  @Test
  void theSamePasswordChangesNothing() {
    User admin = new User("admin@example.test", encoder.encode("same"), "Admin", Role.ADMIN);
    String hash = admin.getPasswordHash();
    when(users.findByEmail("admin@example.test")).thenReturn(Optional.of(admin));

    new AdminAccountInitializer(new AdminProperties("admin@example.test", "same"), users, encoder)
        .run(null);

    assertThat(admin.getPasswordHash()).isEqualTo(hash);
    verify(users, never()).deleteRefreshTokens(any());
  }

  @Test
  void createsTheAdminWhenItDoesNotExist() {
    when(users.findByEmail("admin@example.test")).thenReturn(Optional.empty());

    new AdminAccountInitializer(new AdminProperties("admin@example.test", "secret"), users, encoder)
        .run(null);

    verify(users).save(any(User.class));
  }
}
