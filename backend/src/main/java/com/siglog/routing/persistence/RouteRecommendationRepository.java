package com.siglog.routing.persistence;

import com.siglog.routing.domain.RouteRecommendation;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RouteRecommendationRepository extends MongoRepository<RouteRecommendation, String> {
    List<RouteRecommendation> findByActiveTrueOrderByCalculatedAtDesc();
    List<RouteRecommendation> findByDeliveryId(String deliveryId);
}
