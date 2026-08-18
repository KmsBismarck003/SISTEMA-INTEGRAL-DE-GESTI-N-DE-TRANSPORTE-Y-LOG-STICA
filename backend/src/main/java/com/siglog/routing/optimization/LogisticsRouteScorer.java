package com.siglog.routing.optimization;

import com.siglog.domain.Delivery;
import com.siglog.domain.DeliveryStatus;
import com.siglog.domain.FuelRecord;
import com.siglog.domain.Route;
import com.siglog.domain.Vehicle;
import com.siglog.repositories.DeliveryRepository;
import com.siglog.repositories.FuelRecordRepository;
import com.siglog.repositories.RouteRepository;
import com.siglog.routing.config.RoutingProperties;
import com.siglog.routing.domain.RouteAlternative;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
@Slf4j
public class LogisticsRouteScorer implements RouteScoringAlgorithm {

    private final RouteRepository routeRepository;
    private final DeliveryRepository deliveryRepository;
    private final FuelRecordRepository fuelRecordRepository;
    private final RoutingProperties routingProperties;

    @Override
    public void scoreAlternatives(List<RouteAlternative> alternatives, Vehicle vehicle) {
        if (alternatives == null || alternatives.isEmpty()) {
            return;
        }

        log.info("Iniciando scoring para {} alternativas de ruta.", alternatives.size());

        // 1. Find min duration and min distance among all alternatives to use as relative bases
        double minDistance = alternatives.stream()
                .mapToDouble(RouteAlternative::getDistanceKm)
                .min()
                .orElse(1.0);

        double minDuration = alternatives.stream()
                .mapToDouble(RouteAlternative::getEstimatedDurationMin)
                .min()
                .orElse(1.0);

        // 2. Determine fuel efficiency base Km/L for the vehicle
        Double vehicleKmPerLiter = getVehicleKmPerLiter(vehicle);
        log.debug("Eficiencia de combustible calculada para el vehículo: {} km/L", vehicleKmPerLiter);

        // 3. Retrieve historical data for each origin/destination pair
        // Since all alternatives share the same origin and destination names, we fetch OD history once
        String origin = alternatives.get(0).getOrigin();
        String destination = alternatives.get(0).getDestination();
        List<Delivery> historicalDeliveries = getHistoricalDeliveries(origin, destination);
        
        int totalHistoryTrips = historicalDeliveries.size();
        boolean hasHistory = totalHistoryTrips >= 3; // require at least 3 completed trips to consider history significant

        double punctualityRate = 1.0;
        double avgDelayMin = 0.0;
        double incidentRate = 0.0;

        if (totalHistoryTrips > 0) {
            long punctualTrips = historicalDeliveries.stream()
                    .filter(d -> d.getDelayMin() == null || d.getDelayMin() <= 15)
                    .count();
            punctualityRate = (double) punctualTrips / totalHistoryTrips;

            double totalDelay = historicalDeliveries.stream()
                    .mapToDouble(d -> d.getDelayMin() != null ? d.getDelayMin() : 0.0)
                    .sum();
            avgDelayMin = totalDelay / totalHistoryTrips;

            long totalIncidents = historicalDeliveries.stream()
                    .mapToInt(d -> d.getIncidents() != null ? d.getIncidents().size() : 0)
                    .sum();
            incidentRate = (double) totalIncidents / totalHistoryTrips;
        }

        log.debug("Estadísticas históricas de ruta {} -> {}: viajes={}, puntualidad={:.2f}, retraso prom={:.1f}m, incidentes={:.2f}",
                origin, destination, totalHistoryTrips, punctualityRate, avgDelayMin, incidentRate);

        // 4. Calculate individual scores and total weighted score for each alternative
        RoutingProperties.Weights weights = routingProperties.getWeights();

        for (RouteAlternative alt : alternatives) {
            // A. Duration Score (faster is better)
            double durationScore = (minDuration / alt.getEstimatedDurationMin()) * 100.0;

            // B. Distance Score (shorter is better)
            double distanceScore = (minDistance / alt.getDistanceKm()) * 100.0;

            // We dynamically sum up the weights of active factors to normalize the score correctly
            double weightedSum = 0.0;
            double sumWeights = 0.0;

            // Duration and Distance are always active
            weightedSum += durationScore * weights.getDuration();
            sumWeights += weights.getDuration();

            weightedSum += distanceScore * weights.getDistance();
            sumWeights += weights.getDistance();

            // Formulate scoring factors map for explanation
            Map<String, Object> factors = new LinkedHashMap<>();
            factors.put("durationScore", Math.round(durationScore * 10.0) / 10.0);
            factors.put("distanceScore", Math.round(distanceScore * 10.0) / 10.0);
            
            if (hasHistory) {
                double reliabilityScore = punctualityRate * 100.0;
                double delayScore = Math.max(0.0, 100.0 - (avgDelayMin * 1.5));
                double riskScore = Math.max(0.0, 100.0 - (incidentRate * 100.0));

                weightedSum += reliabilityScore * weights.getReliability();
                sumWeights += weights.getReliability();

                weightedSum += delayScore * weights.getHistoricalDelay();
                sumWeights += weights.getHistoricalDelay();

                weightedSum += riskScore * weights.getOperationalRisk();
                sumWeights += weights.getOperationalRisk();

                factors.put("reliabilityScore", Math.round(reliabilityScore * 10.0) / 10.0);
                factors.put("historicalDelayScore", Math.round(delayScore * 10.0) / 10.0);
                factors.put("operationalRiskScore", Math.round(riskScore * 10.0) / 10.0);
                factors.put("historyAvailable", true);
                
                // Raw metrics for frontend display
                factors.put("historicalPunctuality", Math.round(punctualityRate * 100.0 * 10.0) / 10.0);
                factors.put("historicalDelayMin", Math.round(avgDelayMin * 10.0) / 10.0);
                factors.put("historicalIncidents", Math.round(incidentRate * 100.0) / 100.0);
            } else {
                factors.put("reliabilityScore", null);
                factors.put("historicalDelayScore", null);
                factors.put("operationalRiskScore", null);
                factors.put("historyAvailable", false);
                
                factors.put("historicalPunctuality", null);
                factors.put("historicalDelayMin", null);
                factors.put("historicalIncidents", null);
            }
            
            if (vehicleKmPerLiter != null) {
                double expectedLiters = alt.getDistanceKm() / vehicleKmPerLiter;
                double minExpectedLiters = minDistance / vehicleKmPerLiter;
                double fuelScore = (minExpectedLiters / expectedLiters) * 100.0;

                weightedSum += fuelScore * weights.getFuelEfficiency();
                sumWeights += weights.getFuelEfficiency();

                factors.put("fuelEfficiencyScore", Math.round(fuelScore * 10.0) / 10.0);
                factors.put("expectedFuelLiters", Math.round(expectedLiters * 10.0) / 10.0);
                factors.put("fuelEfficiencyAvailable", true);
                factors.put("vehicleKmPerLiter", Math.round(vehicleKmPerLiter * 10.0) / 10.0);
            } else {
                factors.put("fuelEfficiencyScore", null);
                factors.put("expectedFuelLiters", null);
                factors.put("fuelEfficiencyAvailable", false);
                factors.put("vehicleKmPerLiter", null);
            }
            
            factors.put("historicalTrips", totalHistoryTrips);

            // Compute total normalized score (scaled back to 0-100)
            double totalScore = sumWeights > 0 ? (weightedSum / sumWeights) : 0.0;

            alt.setTotalScore(Math.round(totalScore * 10.0) / 10.0);
            alt.setScoringFactors(factors);
        }

        // Sort alternatives by total score descending (highest score first)
        alternatives.sort(Comparator.comparingDouble(RouteAlternative::getTotalScore).reversed());
    }

    private Double getVehicleKmPerLiter(Vehicle vehicle) {
        if (vehicle == null) {
            return null;
        }

        // Query historical fuel records for this vehicle to find average efficiency
        List<FuelRecord> fuelRecords = fuelRecordRepository.findByVehicleId(vehicle.getId());
        List<FuelRecord> approvedRecords = fuelRecords.stream()
                .filter(r -> "APPROVED".equalsIgnoreCase(r.getStatus()) || "APROBADO".equalsIgnoreCase(r.getStatus()))
                .filter(r -> r.getFuelEfficiency() != null && r.getFuelEfficiency() > 0)
                .collect(Collectors.toList());

        if (!approvedRecords.isEmpty()) {
            double totalEff = approvedRecords.stream()
                    .mapToDouble(FuelRecord::getFuelEfficiency)
                    .sum();
            return totalEff / approvedRecords.size();
        }

        return null; // Return null if no historical fuel records exist. Do not invent efficiency.
    }

    private List<Delivery> getHistoricalDeliveries(String origin, String destination) {
        // Find all active routes matching origin and destination
        List<Route> routes = routeRepository.findAll().stream()
                .filter(Route::isActive)
                .filter(r -> r.getOrigin().equalsIgnoreCase(origin.trim()) && r.getDestination().equalsIgnoreCase(destination.trim()))
                .collect(Collectors.toList());

        List<Delivery> allODDeliveries = new ArrayList<>();
        for (Route r : routes) {
            List<Delivery> routeDeliveries = deliveryRepository.findByRouteId(r.getId()).stream()
                    .filter(d -> d.getStatus() == DeliveryStatus.COMPLETADO || d.getStatus() == DeliveryStatus.ENTREGADO)
                    .collect(Collectors.toList());
            allODDeliveries.addAll(routeDeliveries);
        }
        return allODDeliveries;
    }
}
