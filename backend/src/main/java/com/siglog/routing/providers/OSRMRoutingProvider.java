package com.siglog.routing.providers;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.siglog.routing.config.RoutingProperties;
import com.siglog.routing.domain.RouteAlternative;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Component
@RequiredArgsConstructor
@Slf4j
public class OSRMRoutingProvider implements RoutingProvider {

    private final RoutingProperties routingProperties;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5)) // short timeout to prevent blocking backend
            .build();

    @Override
    public Map<String, Object> geocode(String address) {
        log.info("Geocodificando via Nominatim: {}", address);
        try {
            String encodedAddress = URLEncoder.encode(address, StandardCharsets.UTF_8);
            String url = String.format("%s/search?q=%s&format=json&limit=1", 
                    routingProperties.getNominatimUrl(), encodedAddress);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("User-Agent", "SIG-LOG/1.0 (contact: admin@siglog.com)")
                    .header("Accept", "application/json")
                    .timeout(Duration.ofSeconds(4))
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                log.error("Nominatim API devolvió status: {}, body: {}", response.statusCode(), response.body());
                throw new RuntimeException("Nominatim API error " + response.statusCode());
            }

            JsonNode root = objectMapper.readTree(response.body());
            if (root.isArray() && root.size() > 0) {
                JsonNode result = root.get(0);
                Map<String, Object> coords = new HashMap<>();
                coords.put("lat", result.get("lat").asDouble());
                coords.put("lng", result.get("lon").asDouble());
                coords.put("displayName", result.get("display_name").asText());
                return coords;
            } else {
                throw new IllegalArgumentException("Dirección no encontrada por el geocodificador.");
            }
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error al geocodificar dirección: {}", address, e);
            throw new RuntimeException("Servicio de geocodificación no disponible temporalmente: " + e.getMessage());
        }
    }

    @Override
    public List<RouteAlternative> calculateAlternatives(
            double originLat, double originLng, 
            double destLat, double destLng,
            String originName, String destName) {
        
        log.info("Calculando alternativas OSRM de {},{} a {},{}", originLat, originLng, destLat, destLng);
        List<RouteAlternative> alternatives = new ArrayList<>();
        
        try {
            // OSRM coordinates format: lon,lat;lon,lat
            // Request alternatives=true
            String url = String.format(Locale.US, "%s/route/v1/driving/%f,%f;%f,%f?overview=full&geometries=geojson&alternatives=true",
                    routingProperties.getOsrmUrl(), originLng, originLat, destLng, destLat);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("User-Agent", "SIG-LOG/1.0 (contact: admin@siglog.com)")
                    .header("Accept", "application/json")
                    .timeout(Duration.ofSeconds(5))
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                log.error("OSRM API devolvió status: {}, body: {}", response.statusCode(), response.body());
                throw new RuntimeException("OSRM API error " + response.statusCode());
            }

            JsonNode root = objectMapper.readTree(response.body());
            JsonNode routes = root.get("routes");
            
            if (routes != null && routes.isArray() && routes.size() > 0) {
                for (int i = 0; i < routes.size(); i++) {
                    JsonNode routeNode = routes.get(i);
                    double distanceMeters = routeNode.get("distance").asDouble();
                    double durationSeconds = routeNode.get("duration").asDouble();
                    JsonNode geometryNode = routeNode.get("geometry");

                    double distanceKm = Math.round((distanceMeters / 1000.0) * 100.0) / 100.0;
                    int durationMin = (int) Math.round(durationSeconds / 60.0);

                    RouteAlternative alt = RouteAlternative.builder()
                            .name("Alternativa OSRM #" + (i + 1))
                            .origin(originName)
                            .destination(destName)
                            .originLat(originLat)
                            .originLng(originLng)
                            .destinationLat(destLat)
                            .destinationLng(destLng)
                            .distanceKm(distanceKm)
                            .estimatedDurationMin(durationMin)
                            .geometry(objectMapper.writeValueAsString(geometryNode))
                            .provider("OSRM")
                            .calculatedAt(Instant.now())
                            .build();
                    
                    alternatives.add(alt);
                }
            }
        } catch (Exception e) {
            log.error("Error al calcular rutas en OSRM: ", e);
            // We return empty/throw to let application layer handle the fallback strategy
            throw new RuntimeException("OSRM routing service failed or timed out: " + e.getMessage());
        }
        
        return alternatives;
    }
}
