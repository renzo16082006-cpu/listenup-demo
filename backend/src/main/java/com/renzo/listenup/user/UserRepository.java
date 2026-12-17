package com.renzo.listenup.user;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, UUID> {

  Optional<User> findByEmail(String email);

  boolean existsByEmail(String email);

  /**
   * Borra los invitados creados antes de {@code cutoff}. Sus datos se borran con ellos (ON DELETE
   * CASCADE en todas las tablas que apuntan a users). Devuelve cuántos se han borrado.
   */
  @Modifying
  @Query(value = "DELETE FROM users WHERE guest AND created_at < :cutoff", nativeQuery = true)
  int deleteGuestsCreatedBefore(Instant cutoff);

  /** Cierra todas las sesiones de un usuario (al cambiar su contraseña). */
  @Modifying
  @Query(value = "DELETE FROM refresh_tokens WHERE user_id = :userId", nativeQuery = true)
  void deleteRefreshTokens(UUID userId);
}
