package com.siglog.repositories;

import com.siglog.domain.Route;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface RouteRepository extends MongoRepository<Route, String> {
    Optional<Route> findByName(String name);
}
