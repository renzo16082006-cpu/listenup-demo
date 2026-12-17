package com.renzo.listenup.clip;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Datos que envía el ADMIN para crear o editar una colección. */
public record CollectionRequest(
    @NotBlank @Size(max = 100) String name,
    @NotNull @Size(max = 500) String description,
    int sortOrder) {}
