package com.siglog.repositories;

import com.siglog.domain.Vehicle;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface VehicleRepository extends MongoRepository<Vehicle, String> {
    Optional<Vehicle> findByPlate(String plate);
    boolean existsByPlate(String plate);
}
