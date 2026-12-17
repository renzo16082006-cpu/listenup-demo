package com.renzo.listenup.attempt;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * Respuesta de un usuario a un dictado.
 *
 * @param answer lo que ha escrito; puede estar vacío, pero no superar los 500 caracteres
 * @param hintsUsed cuántas palabras de ayuda extra ha pedido
 * @param replays cuántas veces ha vuelto a escuchar el clip
 * @param words lo escrito en cada hueco de la escena, en orden (vacío si no se escribió nada); si
 *     llega, se corrige casilla a casilla en vez de alinear el texto libre
 */
public record CheckRequest(
    @NotNull @Size(max = 500) String answer,
    @Min(0) @Max(1000) int hintsUsed,
    @Min(0) @Max(1000) int replays,
    @Size(max = 300) List<@NotNull @Size(max = 100) String> words) {}
