package com.renzo.listenup.clip;

import com.renzo.listenup.common.error.ConflictException;
import com.renzo.listenup.common.error.NotFoundException;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CollectionService {

  private final ClipCollectionRepository collections;
  private final ClipRepository clips;

  public CollectionService(ClipCollectionRepository collections, ClipRepository clips) {
    this.collections = collections;
    this.clips = clips;
  }

  public List<CollectionResponse> list() {
    return collections.findAllByOrderBySortOrderAscIdAsc().stream()
        .map(collection ->
            CollectionResponse.from(collection, clips.countByCollectionId(collection.getId())))
        .toList();
  }

  @Transactional
  public CollectionResponse create(CollectionRequest request) {
    requireNameIsFree(request.name(), null);
    return CollectionResponse.from(collections.save(new ClipCollection(request)), 0);
  }

  @Transactional
  public CollectionResponse update(long id, CollectionRequest request) {
    ClipCollection collection = find(id);
    requireNameIsFree(request.name(), id);
    collection.update(request);
    return CollectionResponse.from(collection, clips.countByCollectionId(id));
  }

  @Transactional
  public void delete(long id) {
    ClipCollection collection = find(id);
    if (clips.existsByCollectionId(id)) {
      throw new ConflictException("This collection still has clips. Move or delete them first.");
    }
    collections.delete(collection);
  }

  private ClipCollection find(long id) {
    return collections
        .findById(id)
        .orElseThrow(() -> new NotFoundException("Collection not found"));
  }

  /** El nombre es único; {@code ownId} permite que una colección conserve su propio nombre. */
  private void requireNameIsFree(String name, Long ownId) {
    collections
        .findByNameIgnoreCase(name.trim())
        .filter(existing -> !existing.getId().equals(ownId))
        .ifPresent(existing -> {
          throw new ConflictException("There is already a collection with this name");
        });
  }
}
