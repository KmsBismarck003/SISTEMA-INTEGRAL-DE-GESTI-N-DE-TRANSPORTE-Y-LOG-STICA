package com.siglog.repositories;

import com.siglog.domain.MaintenanceRecord;
import com.siglog.domain.MaintenanceStatus;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.time.Instant;
import java.util.List;

public interface MaintenanceRecordRepository extends MongoRepository<MaintenanceRecord, String> {
    List<MaintenanceRecord> findByVehicleId(String vehicleId);
    List<MaintenanceRecord> findByStatus(MaintenanceStatus status);
    List<MaintenanceRecord> findByNextMaintenanceDateBeforeAndStatus(Instant date, MaintenanceStatus status);
}
