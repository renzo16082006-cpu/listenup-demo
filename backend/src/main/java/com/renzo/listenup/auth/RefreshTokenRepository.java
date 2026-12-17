package com.renzo.listenup.auth;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

  Optional<RefreshToken> findByTokenHash(String tokenHash);

  @Modifying
  @Query("delete from RefreshToken t where t.tokenHash = :tokenHash")
  void deleteByTokenHash(String tokenHash);

  /** Limpieza: los tokens caducados de un usuario ya no sirven para nada. */
  @Modifying
  @Query("delete from RefreshToken t where t.user.id = :userId and t.expiresAt <= :now")
  void deleteExpired(UUID userId, Instant now);
}
