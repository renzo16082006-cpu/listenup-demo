package com.renzo.listenup.clip;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/**
 * Una línea de la escena: dónde empieza (en segundos del vídeo), dónde acaba y qué se dice. {@code
 * endSeconds} es opcional: sin él, la línea acaba donde empieza la siguiente.
 */
public record ClipLineRequest(
    @NotNull @DecimalMin("0") BigDecimal startSeconds,
    @DecimalMin("0") BigDecimal endSeconds,
    @NotBlank @Size(max = 300) String text) {}
