package com.renzo.listenup.clip;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Colecciones: la lista es pública; crear, editar y borrar exige el rol ADMIN. */
@RestController
public class CollectionController {

  private final CollectionService service;

  public CollectionController(CollectionService service) {
    this.service = service;
  }

  @GetMapping("/api/collections")
  public List<CollectionResponse> list() {
    return service.list();
  }

  @PostMapping("/api/admin/collections")
  @ResponseStatus(HttpStatus.CREATED)
  public CollectionResponse create(@Valid @RequestBody CollectionRequest request) {
    return service.create(request);
  }

  @PutMapping("/api/admin/collections/{id}")
  public CollectionResponse update(
      @PathVariable long id, @Valid @RequestBody CollectionRequest request) {
    return service.update(id, request);
  }

  @DeleteMapping("/api/admin/collections/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@PathVariable long id) {
    service.delete(id);
  }
}
