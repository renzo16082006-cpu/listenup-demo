package com.renzo.listenup.clip;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Grupo de clips ("TED talks", "Movie trailers"...). Se llama ClipCollection y no Collection para
 * no chocar con {@link java.util.Collection}.
 */
@Entity
@Table(name = "collections")
public class ClipCollection {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  private String name;
  private String description;
  private int sortOrder;

  /** Constructor vacío que necesita JPA. */
  protected ClipCollection() {}

  public ClipCollection(CollectionRequest request) {
    update(request);
  }

  public void update(CollectionRequest request) {
    this.name = request.name().trim();
    this.description = request.description().trim();
    this.sortOrder = request.sortOrder();
  }

  public Long getId() {
    return id;
  }

  public String getName() {
    return name;
  }

  public String getDescription() {
    return description;
  }

  public int getSortOrder() {
    return sortOrder;
  }
}
