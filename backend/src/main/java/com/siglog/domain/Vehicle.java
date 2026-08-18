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
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Document(collection = "vehicles")
public class Vehicle {

    @Id
    private String id;

    @Indexed(unique = true)
    @NotBlank(message = "La placa es obligatoria")
    private String plate;

    @NotBlank(message = "La marca es obligatoria")
    private String brand;

    @NotBlank(message = "El modelo es obligatorio")
    private String model;

    private Integer year;

    private String type; // TRACTOCAMION, VAN, CAMIONETA

    @Positive(message = "La capacidad debe ser mayor que 0")
    private Double capacityKg;

    @PositiveOrZero(message = "El odómetro no puede ser negativo")
    private Double odometerKm;

    private String fuelType; // DIESEL, GASOLINA, ELECTRICO

    private String branch;

    private VehicleStatus status;

    private boolean active;

    private List<String> photos;

    private Instant createdAt;
}
