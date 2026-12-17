package com.renzo.listenup.clip;

/**
 * @param clipCount cuántos clips tiene (la portada solo enseña las colecciones con contenido)
 */
public record CollectionResponse(
    Long id, String name, String description, int sortOrder, long clipCount) {

  static CollectionResponse from(ClipCollection collection, long clipCount) {
    return new CollectionResponse(
        collection.getId(),
        collection.getName(),
        collection.getDescription(),
        collection.getSortOrder(),
        clipCount);
  }
}
