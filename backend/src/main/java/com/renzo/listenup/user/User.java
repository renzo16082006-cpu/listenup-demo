package com.renzo.listenup.user;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

/**
 * Cuenta de usuario. La contraseña nunca se guarda: solo su hash BCrypt.
 *
 * <p>Un invitado ({@code guest}) es una cuenta temporal con rol USER: email y contraseña al azar
 * que nadie conoce, así que solo se entra con el botón de invitado. Se borra a las 24 horas.
 */
@Entity
@Table(name = "users")
public class User {

  @Id private UUID id;

  private String email;
  private String passwordHash;
  private String displayName;

  @Enumerated(EnumType.STRING)
  private Role role;

  private boolean guest;

  private Instant createdAt;

  /** Constructor vacío que necesita JPA. */
  protected User() {}

  public User(String email, String passwordHash, String displayName, Role role) {
    // El id se genera aquí (no en la base de datos), así existe antes de guardar.
    this.id = UUID.randomUUID();
    this.email = email;
    this.passwordHash = passwordHash;
    this.displayName = displayName;
    this.role = role;
  }

  /**
   * Invitado nuevo. Nunca es ADMIN. El email usa el dominio reservado {@code .invalid}, que no
   * puede existir, y la contraseña cifrada es un valor al azar que no se guarda en ningún sitio.
   */
  public static User guest(String passwordHash) {
    User user =
        new User("guest-" + UUID.randomUUID() + "@guest.invalid", passwordHash, "Guest", Role.USER);
    user.guest = true;
    return user;
  }

  /** Los emails se comparan sin mayúsculas ni espacios alrededor. */
  public static String normalizeEmail(String email) {
    return email.trim().toLowerCase(Locale.ROOT);
  }

  @PrePersist
  void onCreate() {
    createdAt = Instant.now();
  }

  public UUID getId() {
    return id;
  }

  public String getEmail() {
    return email;
  }

  public String getPasswordHash() {
    return passwordHash;
  }

  /** Nueva contraseña (ya cifrada). */
  void changePassword(String passwordHash) {
    this.passwordHash = passwordHash;
  }

  public String getDisplayName() {
    return displayName;
  }

  public Role getRole() {
    return role;
  }

  public boolean isGuest() {
    return guest;
  }
}
