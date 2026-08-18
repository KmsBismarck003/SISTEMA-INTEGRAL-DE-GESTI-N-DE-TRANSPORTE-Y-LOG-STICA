package com.siglog.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Document(collection = "fuel_records")
public class FuelRecord {

    @Id
    private String id;

    @Indexed
    private String vehicleId; // Reference to Vehicle

    @Indexed
    private Instant date;

    @Positive(message = "Los litros deben ser mayores que 0")
    private Double liters;

    @PositiveOrZero(message = "El costo no puede ser negativo")
    private Double cost;

    @PositiveOrZero(message = "El odómetro no puede ser negativo")
    private Double odometerKm;

    private String fuelType;

    private String gasStation;

    private Double fuelEfficiency; // Calculated: (odometerKm - previousOdometerKm) / liters

    private String operatorId; // Reference to Operator

    private String ticketNumber; // Invoice/ticket number

    private String ticketPhoto; // Base64 or URL evidence

    private String status; // PENDING, APPROVED, REJECTED

    private String rejectionReason; // Rejection note

    private String deliveryId; // Linked delivery
}
