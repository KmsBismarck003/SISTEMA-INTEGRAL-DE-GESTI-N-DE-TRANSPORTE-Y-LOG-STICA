package com.siglog.routing.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RouteAlternative {
    private String routeId; // reference to Route in DB if applicable
    private String name;
    private String origin;
    private String destination;
    private Double originLat;
    private Double originLng;
    private Double destinationLat;
    private Double destinationLng;
    private Double distanceKm;
    private Integer estimatedDurationMin;
    private String geometry;
    private String provider;
    private Instant calculatedAt;
    private Double totalScore;
    private Map<String, Object> scoringFactors;
}
