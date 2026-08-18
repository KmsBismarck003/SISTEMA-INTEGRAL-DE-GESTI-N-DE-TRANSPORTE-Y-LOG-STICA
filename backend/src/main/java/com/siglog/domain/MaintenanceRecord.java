package com.siglog.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Document(collection = "maintenance_records")
public class MaintenanceRecord {

    @Id
    private String id;

    @Indexed
    private String vehicleId; // Reference to Vehicle

    private MaintenanceType type;

    @Indexed
    private Instant date;

    private Double odometerKm;

    private String description;

    private Double cost;

    private String provider;

    private Instant nextMaintenanceDate;

    private MaintenanceStatus status;

    private boolean alertTriggered;

    private String notes;
}
