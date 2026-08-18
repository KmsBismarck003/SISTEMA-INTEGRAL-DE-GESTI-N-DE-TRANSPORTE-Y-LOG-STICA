package com.siglog.repositories;

import com.siglog.domain.Plant;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface PlantRepository extends MongoRepository<Plant, String> {
    Optional<Plant> findByName(String name);
    Optional<Plant> findByCode(String code);
    boolean existsByName(String name);
    boolean existsByCode(String code);
}
