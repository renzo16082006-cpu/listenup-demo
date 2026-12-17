package com.renzo.listenup.auth;

import com.renzo.listenup.user.User;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;

/** Refresh token guardado por su hash. Cada uno se usa una sola vez (rotación). */
@Entity
@Table(name = "refresh_tokens")
class RefreshToken {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id")
  private User user;

  private String tokenHash;
  private Instant expiresAt;
  private Instant createdAt;

  /** Constructor vacío que necesita JPA. */
  protected RefreshToken() {}

  RefreshToken(User user, String tokenHash, Instant expiresAt) {
    this.user = user;
    this.tokenHash = tokenHash;
    this.expiresAt = expiresAt;
  }

  @PrePersist
  void onCreate() {
    createdAt = Instant.now();
  }

  User getUser() {
    return user;
  }

  boolean isExpired(Instant now) {
    return !expiresAt.isAfter(now);
  }
}
