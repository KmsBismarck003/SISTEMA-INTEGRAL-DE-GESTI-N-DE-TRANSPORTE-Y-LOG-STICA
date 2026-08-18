package com.siglog.routing.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Data
@Component
@ConfigurationProperties(prefix = "siglog.routing")
public class RoutingProperties {
    private boolean enabled = true;
    private String osrmUrl = "https://router.project-osrm.org";
    private String nominatimUrl = "https://nominatim.openstreetmap.org";
    private Weights weights = new Weights();

    @Data
    public static class Weights {
        private double duration = 0.25;
        private double distance = 0.20;
        private double reliability = 0.20;
        private double historicalDelay = 0.15;
        private double fuelEfficiency = 0.10;
        private double operationalRisk = 0.10;
    }
}
