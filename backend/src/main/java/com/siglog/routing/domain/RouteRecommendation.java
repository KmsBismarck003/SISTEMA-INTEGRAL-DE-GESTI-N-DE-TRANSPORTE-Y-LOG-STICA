package com.siglog.routing.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Document(collection = "route_recommendations")
public class RouteRecommendation {
    @Id
    private String id;

    @Indexed
    private String deliveryId; // Reference to Delivery, nullable

    @Indexed
    private String vehicleId; // Reference to Vehicle, nullable

    @Indexed
    private String operatorId; // Reference to Operator, nullable

    private String origin;
    private String destination;
    private Double originLat;
    private Double originLng;
    private Double destinationLat;
    private Double destinationLng;

    private List<RouteAlternative> alternatives;

    private Integer selectedAlternativeIndex; // index of chosen alternative in the list
    private String selectedRouteId; // routeId of chosen alternative (if matched to Route)

    private String status; // PENDING, ACCEPTED, REJECTED
    private Instant calculatedAt;
    private Instant decisionTimestamp;
    private String requestedBy;

    private String recommendationReason;
    private boolean active;
}
