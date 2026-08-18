package com.siglog.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Incident {
    private Instant time;
    private String type; // e.g. "BLOQUEO", "ACCIDENTE", "RETRASO_CLIENTE"
    private String description;
    private Boolean vehicleDamage;
    private String damageDescription;
    private String damagePhoto; // Base64 or photo URL
}
