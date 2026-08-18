package com.siglog.routing.application;

import com.siglog.domain.Delivery;
import com.siglog.domain.Route;
import com.siglog.domain.Vehicle;
import com.siglog.domain.FuelRecord;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.repositories.DeliveryRepository;
import com.siglog.repositories.RouteRepository;
import com.siglog.repositories.VehicleRepository;
import com.siglog.repositories.FuelRecordRepository;
import com.siglog.routing.config.RoutingProperties;
import com.siglog.routing.domain.RouteAlternative;
import com.siglog.routing.domain.RouteRecommendation;
import com.siglog.routing.optimization.RouteScoringAlgorithm;
import com.siglog.routing.persistence.RouteRecommendationRepository;
import com.siglog.routing.providers.RoutingProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class RoutingApplicationService {

    private final RouteRecommendationRepository recommendationRepository;
    private final RouteRepository routeRepository;
    private final DeliveryRepository deliveryRepository;
    private final VehicleRepository vehicleRepository;
    private final FuelRecordRepository fuelRecordRepository;
    private final RoutingProvider routingProvider;
    private final RouteScoringAlgorithm scoringAlgorithm;
    private final RoutingProperties routingProperties;

    public boolean isRoutingEnabled() {
        return routingProperties.isEnabled();
    }

    private void checkEnabled() {
        if (!routingProperties.isEnabled()) {
            throw new IllegalStateException("El módulo de optimización y ruteo está deshabilitado administrativamente.");
        }
    }

    private double[] parseCoords(String input) {
        if (input == null) return null;
        try {
            String clean = input.trim();
            if (clean.startsWith("Coordenadas:") || clean.startsWith("Coordenada:")) {
                clean = clean.substring(clean.indexOf(":") + 1).trim();
            }
            clean = clean.replace("(", "").replace(")", "").replace("[", "").replace("]", "").trim();
            String[] parts = clean.split(",");
            if (parts.length == 2) {
                double lat = Double.parseDouble(parts[0].trim());
                double lng = Double.parseDouble(parts[1].trim());
                return new double[]{lat, lng};
            }
        } catch (Exception e) {
            // Ignore
        }
        return null;
    }

    public List<RouteAlternative> calculateOnly(String origin, String destination, String vehicleId) {
        checkEnabled();
        
        Double originLat = null, originLng = null, destLat = null, destLng = null;
        String resolvedOriginName = origin;
        String resolvedDestName = destination;

        double[] parsedOrigin = parseCoords(origin);
        if (parsedOrigin != null) {
            originLat = parsedOrigin[0];
            originLng = parsedOrigin[1];
        }

        double[] parsedDest = parseCoords(destination);
        if (parsedDest != null) {
            destLat = parsedDest[0];
            destLng = parsedDest[1];
        }

        // Try to geocode if coordinates are not parsed yet
        if (originLat == null || destLat == null) {
            try {
                if (originLat == null) {
                    Map<String, Object> oCoords = routingProvider.geocode(origin);
                    originLat = (Double) oCoords.get("lat");
                    originLng = (Double) oCoords.get("lng");
                    if (oCoords.containsKey("displayName")) {
                        resolvedOriginName = (String) oCoords.get("displayName");
                    }
                }
                
                if (destLat == null) {
                    Map<String, Object> dCoords = routingProvider.geocode(destination);
                    destLat = (Double) dCoords.get("lat");
                    destLng = (Double) dCoords.get("lng");
                    if (dCoords.containsKey("displayName")) {
                        resolvedDestName = (String) dCoords.get("displayName");
                    }
                }
            } catch (Exception e) {
                log.warn("Fallo en geocodificación para calcular: {}. Intentando usar rutas existentes.", e.getMessage());
            }
        }

        List<RouteAlternative> alternatives = new ArrayList<>();

        if (originLat != null && destLat != null) {
            try {
                alternatives = routingProvider.calculateAlternatives(originLat, originLng, destLat, destLng, resolvedOriginName, resolvedDestName);
            } catch (Exception e) {
                log.warn("Fallo al obtener alternativas de OSRM: {}. Intentando usar rutas de base de datos.", e.getMessage());
            }
        }

        // Consult existing DB routes as alternatives/fallbacks
        List<RouteAlternative> dbAlternatives = getDatabaseAlternatives(origin, destination);
        
        // Merge lists avoiding duplicates based on name/distance
        alternatives = mergeAlternatives(alternatives, dbAlternatives);

        if (alternatives.isEmpty()) {
            throw new RuntimeException("No se pudieron calcular alternativas reales ni se encontraron rutas históricas registradas.");
        }

        // Retrieve vehicle details for scoring
        Vehicle vehicle = null;
        if (vehicleId != null && !vehicleId.trim().isEmpty()) {
            vehicle = vehicleRepository.findById(vehicleId).orElse(null);
        }

        // Score alternatives
        scoringAlgorithm.scoreAlternatives(alternatives, vehicle);

        return alternatives;
    }

    public RouteRecommendation recommendRoute(
            String origin, String destination, 
            String deliveryId, String vehicleId, 
            String operatorId, String username) {
        
        checkEnabled();
        log.info("Generando recomendación de ruta para entrega={}, vehículo={}", deliveryId, vehicleId);

        // Fetch coordinates
        Double originLat = null, originLng = null, destLat = null, destLng = null;
        String resolvedOriginName = origin;
        String resolvedDestName = destination;

        double[] parsedOrigin = parseCoords(origin);
        if (parsedOrigin != null) {
            originLat = parsedOrigin[0];
            originLng = parsedOrigin[1];
        }

        double[] parsedDest = parseCoords(destination);
        if (parsedDest != null) {
            destLat = parsedDest[0];
            destLng = parsedDest[1];
        }

        if (originLat == null || destLat == null) {
            try {
                if (originLat == null) {
                    Map<String, Object> oCoords = routingProvider.geocode(origin);
                    originLat = (Double) oCoords.get("lat");
                    originLng = (Double) oCoords.get("lng");
                    if (oCoords.containsKey("displayName")) {
                        resolvedOriginName = (String) oCoords.get("displayName");
                    }
                }

                if (destLat == null) {
                    Map<String, Object> dCoords = routingProvider.geocode(destination);
                    destLat = (Double) dCoords.get("lat");
                    destLng = (Double) dCoords.get("lng");
                    if (dCoords.containsKey("displayName")) {
                        resolvedDestName = (String) dCoords.get("displayName");
                    }
                }
            } catch (Exception e) {
                log.warn("Fallo geocodificación de recomendación: {}. Buscando fallback.", e.getMessage());
            }
        }

        List<RouteAlternative> alternatives = new ArrayList<>();

        if (originLat != null && destLat != null) {
            try {
                alternatives = routingProvider.calculateAlternatives(originLat, originLng, destLat, destLng, resolvedOriginName, resolvedDestName);
            } catch (Exception e) {
                log.warn("Fallo OSRM para recomendación: {}. Buscando fallback.", e.getMessage());
            }
        }

        // Get database alternatives for compatibility and fallback
        List<RouteAlternative> dbAlternatives = getDatabaseAlternatives(origin, destination);
        alternatives = mergeAlternatives(alternatives, dbAlternatives);

        if (alternatives.isEmpty()) {
            throw new RuntimeException("No fue posible calcular la ruta (proveedor no disponible) y no hay rutas registradas en base de datos para este trayecto.");
        }

        // Fetch vehicle for scoring
        Vehicle vehicle = null;
        if (vehicleId != null && !vehicleId.trim().isEmpty()) {
            vehicle = vehicleRepository.findById(vehicleId).orElse(null);
        }

        // Score
        scoringAlgorithm.scoreAlternatives(alternatives, vehicle);

        // Determine recommended explanation reason
        String reason = buildExplanationReason(alternatives);

        // Create Recommendation document
        RouteRecommendation recommendation = RouteRecommendation.builder()
                .deliveryId(deliveryId)
                .vehicleId(vehicleId)
                .operatorId(operatorId)
                .origin(origin)
                .destination(destination)
                .originLat(originLat != null ? originLat : (alternatives.isEmpty() ? null : alternatives.get(0).getOriginLat()))
                .originLng(originLng != null ? originLng : (alternatives.isEmpty() ? null : alternatives.get(0).getOriginLng()))
                .destinationLat(destLat != null ? destLat : (alternatives.isEmpty() ? null : alternatives.get(0).getDestinationLat()))
                .destinationLng(destLng != null ? destLng : (alternatives.isEmpty() ? null : alternatives.get(0).getDestinationLng()))
                .alternatives(alternatives)
                .status("PENDING")
                .calculatedAt(Instant.now())
                .requestedBy(username)
                .recommendationReason(reason)
                .active(true)
                .build();

        return recommendationRepository.save(recommendation);
    }

    public List<RouteRecommendation> getHistory() {
        checkEnabled();
        return recommendationRepository.findByActiveTrueOrderByCalculatedAtDesc();
    }

    public RouteRecommendation getRecommendationById(String id) {
        checkEnabled();
        return recommendationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recomendación de ruta no encontrada con ID: " + id));
    }

    public RouteRecommendation acceptRecommendation(String id, int alternativeIndex, String username) {
        checkEnabled();
        RouteRecommendation rec = getRecommendationById(id);
        
        if (alternativeIndex < 0 || alternativeIndex >= rec.getAlternatives().size()) {
            throw new IllegalArgumentException("Índice de alternativa inválido.");
        }

        RouteAlternative selected = rec.getAlternatives().get(alternativeIndex);
        
        // Enforce that a Route entity exists in the database for the selected alternative
        String routeId = selected.getRouteId();
        if (routeId == null || routeId.trim().isEmpty() || !routeRepository.existsById(routeId)) {
            // Create a new Route document
            Route newRoute = Route.builder()
                    .name("Ruta de OSRM: " + selected.getOrigin() + " - " + selected.getDestination() + " (#" + (alternativeIndex + 1) + ")")
                    .origin(selected.getOrigin())
                    .destination(selected.getDestination())
                    .distanceKm(selected.getDistanceKm())
                    .estimatedDurationMin(selected.getEstimatedDurationMin())
                    .originLat(selected.getOriginLat())
                    .originLng(selected.getOriginLng())
                    .destinationLat(selected.getDestinationLat())
                    .destinationLng(selected.getDestinationLng())
                    .geometry(selected.getGeometry())
                    .routingProvider(selected.getProvider())
                    .baseFrequency(1)
                    .active(true)
                    .createdAt(Instant.now())
                    .build();
            
            Route savedRoute = routeRepository.save(newRoute);
            routeId = savedRoute.getId();
            selected.setRouteId(routeId);
        }

        // Update recommendation
        rec.setSelectedAlternativeIndex(alternativeIndex);
        rec.setSelectedRouteId(routeId);
        rec.setStatus("ACCEPTED");
        rec.setDecisionTimestamp(Instant.now());
        recommendationRepository.save(rec);

        // Update Delivery if applicable
        if (rec.getDeliveryId() != null && !rec.getDeliveryId().trim().isEmpty()) {
            Optional<Delivery> deliveryOpt = deliveryRepository.findById(rec.getDeliveryId());
            if (deliveryOpt.isPresent()) {
                Delivery delivery = deliveryOpt.get();
                delivery.setRouteId(routeId);
                delivery.setEstimatedDurationMin(selected.getEstimatedDurationMin());
                delivery.setRouteRecommendationId(rec.getId());
                deliveryRepository.save(delivery);
                log.info("Entrega ID={} actualizada con la ruta recomendada ID={}", delivery.getId(), routeId);
            }
        }

        return rec;
    }

    public RouteRecommendation rejectRecommendation(String id, String username) {
        checkEnabled();
        RouteRecommendation rec = getRecommendationById(id);
        rec.setStatus("REJECTED");
        rec.setDecisionTimestamp(Instant.now());
        return recommendationRepository.save(rec);
    }

    private List<RouteAlternative> getDatabaseAlternatives(String origin, String destination) {
        List<Route> dbRoutes = routeRepository.findAll().stream()
                .filter(Route::isActive)
                .filter(r -> r.getOrigin().equalsIgnoreCase(origin.trim()) && r.getDestination().equalsIgnoreCase(destination.trim()))
                .collect(Collectors.toList());

        List<RouteAlternative> alternatives = new ArrayList<>();
        for (int i = 0; i < dbRoutes.size(); i++) {
            Route r = dbRoutes.get(i);
            RouteAlternative alt = RouteAlternative.builder()
                    .routeId(r.getId())
                    .name("Ruta BD: " + r.getName())
                    .origin(r.getOrigin())
                    .destination(r.getDestination())
                    .originLat(r.getOriginLat())
                    .originLng(r.getOriginLng())
                    .destinationLat(r.getDestinationLat())
                    .destinationLng(r.getDestinationLng())
                    .distanceKm(r.getDistanceKm())
                    .estimatedDurationMin(r.getEstimatedDurationMin())
                    .geometry(r.getGeometry())
                    .provider("BASE_DE_DATOS")
                    .calculatedAt(Instant.now())
                    .build();
            alternatives.add(alt);
        }
        return alternatives;
    }

    private List<RouteAlternative> mergeAlternatives(List<RouteAlternative> apiAlts, List<RouteAlternative> dbAlts) {
        List<RouteAlternative> merged = new ArrayList<>(apiAlts);
        
        for (RouteAlternative dbAlt : dbAlts) {
            boolean duplicate = false;
            for (RouteAlternative apiAlt : apiAlts) {
                // If they have similar distance and duration, consider it duplicate
                if (Math.abs(apiAlt.getDistanceKm() - dbAlt.getDistanceKm()) < 0.5 
                        && Math.abs(apiAlt.getEstimatedDurationMin() - dbAlt.getEstimatedDurationMin()) < 5) {
                    duplicate = true;
                    // Keep database routeId association if it matched
                    if (apiAlt.getRouteId() == null) {
                        apiAlt.setRouteId(dbAlt.getRouteId());
                    }
                    break;
                }
            }
            if (!duplicate) {
                merged.add(dbAlt);
            }
        }
        return merged;
    }

    private String buildExplanationReason(List<RouteAlternative> alternatives) {
        if (alternatives == null || alternatives.isEmpty()) {
            return "No hay alternativas disponibles.";
        }

        RouteAlternative recommended = alternatives.get(0); // Sorted desc by score
        StringBuilder sb = new StringBuilder();
        sb.append("Se recomienda la ruta '").append(recommended.getName()).append("' con un score de ").append(recommended.getTotalScore()).append("/100.\n");
        
        Map<String, Object> factors = recommended.getScoringFactors();
        if (factors != null) {
            Boolean hasHistory = (Boolean) factors.get("historyAvailable");
            sb.append("Factores clave de ruteo:\n");
            sb.append("- Menor duración estimada: ").append(recommended.getEstimatedDurationMin()).append(" min (Score: ").append(factors.get("durationScore")).append("/100)\n");
            sb.append("- Distancia total de ruta: ").append(recommended.getDistanceKm()).append(" km (Score: ").append(factors.get("distanceScore")).append("/100)\n");
            sb.append("- Eficiencia de combustible esperada (Score: ").append(factors.get("fuelEfficiencyScore")).append("/100, consumo estimado: ").append(factors.get("expectedFuelLiters")).append(" L)\n");
            
            if (hasHistory != null && hasHistory) {
                sb.append("- Confiabilidad basada en puntualidad histórica (Score: ").append(factors.get("reliabilityScore")).append("/100)\n");
                sb.append("- Desempeño de retrasos históricos promedio (Score: ").append(factors.get("historicalDelayScore")).append("/100)\n");
                sb.append("- Riesgo operativo e incidencias en la zona (Score: ").append(factors.get("operationalRiskScore")).append("/100)");
            } else {
                sb.append("- Sin datos históricos suficientes para evaluar puntualidad, retrasos e incidencias.");
            }
        }
        
        return sb.toString();
    }

    public Map<String, Object> getDeliveryResults(String deliveryId) {
        checkEnabled();
        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new ResourceNotFoundException("Entrega no encontrada con ID: " + deliveryId));

        Map<String, Object> results = new LinkedHashMap<>();
        results.put("deliveryId", delivery.getId());
        results.put("deliveryCode", delivery.getDeliveryCode());
        results.put("status", delivery.getStatus());
        results.put("routeRecommendationId", delivery.getRouteRecommendationId());

        RouteRecommendation rec = null;
        if (delivery.getRouteRecommendationId() != null) {
            rec = recommendationRepository.findById(delivery.getRouteRecommendationId()).orElse(null);
        } else {
            // Try fallback query by deliveryId
            List<RouteRecommendation> recs = recommendationRepository.findByDeliveryId(deliveryId);
            if (!recs.isEmpty()) {
                rec = recs.get(0);
            }
        }

        if (rec != null) {
            results.put("recommendationStatus", rec.getStatus());
            results.put("selectedAlternativeIndex", rec.getSelectedAlternativeIndex());
            if (rec.getSelectedAlternativeIndex() != null && rec.getAlternatives() != null 
                    && rec.getSelectedAlternativeIndex() >= 0 
                    && rec.getSelectedAlternativeIndex() < rec.getAlternatives().size()) {
                results.put("selectedAlternative", rec.getAlternatives().get(rec.getSelectedAlternativeIndex()));
            } else {
                results.put("selectedAlternative", null);
            }
        } else {
            results.put("recommendationStatus", null);
            results.put("selectedAlternativeIndex", null);
            results.put("selectedAlternative", null);
        }

        Route route = null;
        if (delivery.getRouteId() != null) {
            route = routeRepository.findById(delivery.getRouteId()).orElse(null);
        }
        results.put("finalRoute", route);
        results.put("estimatedDurationMin", delivery.getEstimatedDurationMin());
        results.put("actualDurationMin", delivery.getActualDurationMin());
        results.put("delayMin", delivery.getDelayMin());
        results.put("incidents", delivery.getIncidents());

        // Find associated fuel records
        List<FuelRecord> fuelRecords = fuelRecordRepository.findByDeliveryId(deliveryId);
        results.put("fuelRecords", fuelRecords);

        return results;
    }
}
