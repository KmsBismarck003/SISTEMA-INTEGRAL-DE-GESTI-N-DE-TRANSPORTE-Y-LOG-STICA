package com.siglog.repositories;

import com.siglog.domain.Delivery;
import com.siglog.domain.DeliveryStatus;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;
import java.util.Optional;

public interface DeliveryRepository extends MongoRepository<Delivery, String> {
    Optional<Delivery> findByDeliveryCode(String deliveryCode);
    List<Delivery> findByOperatorId(String operatorId);
    List<Delivery> findByVehicleId(String vehicleId);
    List<Delivery> findByStatus(DeliveryStatus status);
    List<Delivery> findByRouteId(String routeId);
    boolean existsByDeliveryCode(String deliveryCode);
}
