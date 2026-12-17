package com.renzo.listenup.attempt;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * Lo que el usuario ha escrito para una sola línea de la escena.
 *
 * @param words lo escrito en cada hueco de la línea, en orden; si llega, se corrige casilla a
 *     casilla (ver {@link CheckRequest})
 */
public record LineCheckRequest(
    @NotNull @Size(max = 500) String answer,
    @Size(max = 100) List<@NotNull @Size(max = 100) String> words) {}
