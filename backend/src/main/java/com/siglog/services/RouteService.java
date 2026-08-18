package com.siglog.services;

import com.siglog.domain.Route;
import com.siglog.domain.Delivery;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.repositories.RouteRepository;
import com.siglog.repositories.DeliveryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class RouteService {

    private final RouteRepository routeRepository;
    private final DeliveryRepository deliveryRepository;

    public List<Route> getAllActiveRoutes() {
        log.info("Obteniendo todas las rutas activas");
        return routeRepository.findAll().stream()
                .filter(Route::isActive)
                .collect(Collectors.toList());
    }

    public Optional<Route> getRouteById(String id) {
        log.info("Buscando ruta con ID: {}", id);
        return routeRepository.findById(id)
                .filter(Route::isActive);
    }

    public Route createRoute(Route route) {
        log.info("Registrando nueva ruta de {} a {}", route.getOrigin(), route.getDestination());
        route.setActive(true);
        route.setCreatedAt(Instant.now());
        return routeRepository.save(route);
    }

    public Route updateRoute(String id, Route routeDetails) {
        log.info("Actualizando datos de la ruta con ID: {}", id);
        Route route = routeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ruta no encontrada con ID: " + id));

        route.setOrigin(routeDetails.getOrigin());
        route.setDestination(routeDetails.getDestination());
        route.setDistanceKm(routeDetails.getDistanceKm());
        route.setEstimatedDurationMin(routeDetails.getEstimatedDurationMin());
        route.setOriginLat(routeDetails.getOriginLat());
        route.setOriginLng(routeDetails.getOriginLng());
        route.setDestinationLat(routeDetails.getDestinationLat());
        route.setDestinationLng(routeDetails.getDestinationLng());
        route.setGeometry(routeDetails.getGeometry());
        route.setRoutingProvider(routeDetails.getRoutingProvider());
        
        return routeRepository.save(route);
    }

    public void deleteRouteLogically(String id) {
        log.info("Eliminando de forma lógica ruta con ID: {}", id);
        Route route = routeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ruta no encontrada con ID: " + id));
        route.setActive(false);
        routeRepository.save(route);
    }

    public Map<String, Object> recommendRoute(String origin, String destination) {
        log.info("Calculando recomendación de ruta para origen: '{}' y destino: '{}'", origin, destination);
        
        List<Route> candidates = routeRepository.findAll().stream()
                .filter(Route::isActive)
                .filter(r -> r.getOrigin().equalsIgnoreCase(origin.trim()) && r.getDestination().equalsIgnoreCase(destination.trim()))
                .collect(Collectors.toList());

        Map<String, Object> result = new java.util.HashMap<>();
        result.put("origin", origin);
        result.put("destination", destination);
        result.put("candidateCount", candidates.size());

        if (candidates.isEmpty()) {
            result.put("message", "No se encontraron rutas registradas entre el origen y destino especificados.");
            return result;
        }

        // 1. Ruta más corta (menor distancia en km)
        Route shortest = candidates.stream()
                .min(java.util.Comparator.comparingDouble(Route::getDistanceKm))
                .orElse(null);

        // 2. Ruta más rápida (menor duración estimada en minutos)
        Route fastest = candidates.stream()
                .min(java.util.Comparator.comparingInt(Route::getEstimatedDurationMin))
                .orElse(null);

        // Calculate historical metrics for candidates
        Route mostReliable = null;
        Route bestLogistic = null;
        double minLogisticScore = Double.MAX_VALUE;
        double minAvgDelay = Double.MAX_VALUE;
        boolean hasHistory = false;
        
        Map<String, Map<String, Object>> routeMetrics = new java.util.HashMap<>();

        for (Route route : candidates) {
            List<Delivery> deliveries = deliveryRepository.findByRouteId(route.getId()).stream()
                    .filter(d -> d.getStatus() == com.siglog.domain.DeliveryStatus.COMPLETADO 
                            || d.getStatus() == com.siglog.domain.DeliveryStatus.ENTREGADO)
                    .collect(Collectors.toList());

            double avgDelay = 0.0;
            double punctualityRate = 1.0; // default to perfect if no trips yet
            int totalTrips = deliveries.size();

            if (totalTrips > 0) {
                hasHistory = true;
                double totalDelay = deliveries.stream().mapToDouble(d -> d.getDelayMin() != null ? d.getDelayMin() : 0.0).sum();
                avgDelay = totalDelay / totalTrips;

                long punctualTrips = deliveries.stream()
                        .filter(d -> d.getDelayMin() == null || d.getDelayMin() <= 15)
                        .count();
                punctualityRate = (double) punctualTrips / totalTrips;
            }

            Map<String, Object> metrics = new java.util.HashMap<>();
            metrics.put("totalTrips", totalTrips);
            metrics.put("avgDelayMin", avgDelay);
            metrics.put("punctualityRate", punctualityRate);
            routeMetrics.put(route.getId(), metrics);

            // Criterio de ruta históricamente más confiable (menor retraso promedio, y en caso de empate mayor puntualidad)
            if (totalTrips >= 3) { // Enough history
                if (avgDelay < minAvgDelay) {
                    minAvgDelay = avgDelay;
                    mostReliable = route;
                } else if (avgDelay == minAvgDelay && mostReliable != null) {
                    double currentPunctuality = (double) routeMetrics.get(mostReliable.getId()).get("punctualityRate");
                    if (punctualityRate > currentPunctuality) {
                        mostReliable = route;
                    }
                }
            }

            // Recomendación logística combinada:
            // Si hay histórico (al menos 3 viajes), combinamos: distancia (30%), duración base (40%), y retraso promedio (30%)
            // Si no hay histórico suficiente, combinamos: distancia (40%) y duración base (60%)
            double score;
            if (totalTrips >= 3) {
                score = (route.getEstimatedDurationMin() * 0.4) + (route.getDistanceKm() * 0.3) + (avgDelay * 0.3);
            } else {
                score = (route.getEstimatedDurationMin() * 0.6) + (route.getDistanceKm() * 0.4);
            }

            if (score < minLogisticScore) {
                minLogisticScore = score;
                bestLogistic = route;
            }
        }

        // If no candidate has sufficient history for mostReliable, fallback to fastest
        if (mostReliable == null) {
            mostReliable = fastest;
        }
        if (bestLogistic == null) {
            bestLogistic = fastest;
        }

        result.put("shortest", shortest);
        result.put("fastest", fastest);
        result.put("mostReliable", mostReliable);
        result.put("bestLogistic", bestLogistic);
        result.put("hasHistory", hasHistory);
        result.put("metrics", routeMetrics);

        // Build explanation string
        StringBuilder expl = new StringBuilder();
        expl.append("Análisis de Recomendación Logística:\n");
        expl.append("- Ruta más corta: '").append(shortest.getName()).append("' con ").append(shortest.getDistanceKm()).append(" km.\n");
        expl.append("- Ruta más rápida: '").append(fastest.getName()).append("' con duración estimada de ").append(fastest.getEstimatedDurationMin()).append(" min.\n");
        
        if (hasHistory) {
            expl.append("- Ruta más confiable históricamente: '").append(mostReliable.getName()).append("' basada en un menor retraso promedio.\n");
            expl.append("- Recomendación Logística Combinada: Se recomienda '").append(bestLogistic.getName()).append("' tras balancear distancia (30%), duración base (40%) y retraso histórico (30%).");
        } else {
            expl.append("- Recomendación Logística Combinada: Se recomienda '").append(bestLogistic.getName()).append("' balanceando distancia (40%) y duración base (60%) debido a datos históricos insuficientes (menos de 3 viajes completados).");
        }
        
        result.put("explanation", expl.toString());
        return result;
    }
}
