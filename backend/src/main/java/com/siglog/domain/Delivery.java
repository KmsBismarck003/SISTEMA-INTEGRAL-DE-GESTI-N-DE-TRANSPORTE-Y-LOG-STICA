package com.siglog.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.time.Instant;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Document(collection = "deliveries")
public class Delivery {

    @Id
    private String id;

    @Indexed(unique = true)
    private String deliveryCode;

    @NotBlank(message = "El cliente es obligatorio")
    private String clientId; // Reference to Client

    @NotBlank(message = "La ruta es obligatoria")
    private String routeId;  // Reference to Route

    @NotBlank(message = "El vehículo es obligatorio")
    private String vehicleId; // Reference to Vehicle

    @NotBlank(message = "El operador es obligatorio")
    private String operatorId; // Reference to Operator

    @Indexed
    private Instant date;

    private String scheduledTime; // HH:mm format

    @Positive(message = "La duración estimada debe ser mayor que 0")
    private Integer estimatedDurationMin;

    private Integer actualDurationMin; // Nullable until completed

    @PositiveOrZero(message = "El retraso no puede ser negativo")
    private Integer delayMin; // Defaults to 0

    private String delayReason; // TRAFICO, CLIMA, FALLA_MECANICA, ADUANA, CLIENTE_NO_DISPONIBLE, NINGUNA

    private String cargoType;

    private String cargoDescription;

    @PositiveOrZero(message = "El peso de la carga no puede ser negativo")
    private Double cargoWeightKg;

    @PositiveOrZero(message = "La cantidad de la carga no puede ser negativa")
    private Integer cargoQuantity;

    private Instant departedAt;

    private Instant deliveredAt;

    private DeliveryStatus status;

    @org.springframework.data.annotation.Transient
    private Boolean overdue;

    @org.springframework.data.annotation.Transient
    private Boolean returnOverdue;

    private List<Incident> incidents;

    private Boolean arrivedOk;

    private String deliveryEvidence; // Base64 or photo URL

    private String deliveryNotes;

    private String routeRecommendationId; // Linked route recommendation

    private Instant createdAt;

    private Instant updatedAt;
}
