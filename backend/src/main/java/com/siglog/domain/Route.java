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
@Document(collection = "routes")
public class Route {

    @Id
    private String id;

    @Indexed
    private String name;

    private String origin;

    private String destination;

    private Double distanceKm;

    private Integer estimatedDurationMin;

    private Double originLat;

    private Double originLng;

    private Double destinationLat;

    private Double destinationLng;

    private String geometry;

    private String routingProvider;

    private Integer baseFrequency; // trips per week

    private boolean active;

    private Instant createdAt;
}
