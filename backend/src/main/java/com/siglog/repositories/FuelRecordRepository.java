package com.siglog.repositories;

import com.siglog.domain.FuelRecord;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface FuelRecordRepository extends MongoRepository<FuelRecord, String> {
    List<FuelRecord> findByVehicleId(String vehicleId);
    List<FuelRecord> findByVehicleIdOrderByOdometerKmDesc(String vehicleId);
    List<FuelRecord> findByOperatorId(String operatorId);
    List<FuelRecord> findByDeliveryId(String deliveryId);
}
