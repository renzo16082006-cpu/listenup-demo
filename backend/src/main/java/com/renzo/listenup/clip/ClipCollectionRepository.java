package com.renzo.listenup.clip;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClipCollectionRepository extends JpaRepository<ClipCollection, Long> {

  List<ClipCollection> findAllByOrderBySortOrderAscIdAsc();

  Optional<ClipCollection> findByNameIgnoreCase(String name);
}
