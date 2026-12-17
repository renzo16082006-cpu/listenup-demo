package com.renzo.listenup.common;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

/**
 * Una página de resultados. Se usa en vez de devolver el {@link Page} de Spring directamente porque
 * su formato JSON es interno de Spring y puede cambiar entre versiones.
 */
public record PageResponse<T>(List<T> items, int page, int totalPages, long totalItems) {

  public static <E, T> PageResponse<T> from(Page<E> page, Function<E, T> mapper) {
    return new PageResponse<>(
        page.getContent().stream().map(mapper).toList(),
        page.getNumber(),
        page.getTotalPages(),
        page.getTotalElements());
  }
}
