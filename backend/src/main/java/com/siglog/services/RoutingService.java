package com.siglog.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class RoutingService {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Value("${siglog.routing.osrm-url:https://router.project-osrm.org}")
    private String osrmBaseUrl;

    @Value("${siglog.routing.nominatim-url:https://nominatim.openstreetmap.org}")
    private String nominatimBaseUrl;

    public Map<String, Object> geocode(String address) {
        log.info("Geocodificando dirección: {}", address);
        try {
            String encodedAddress = URLEncoder.encode(address, StandardCharsets.UTF_8);
            String url = String.format("%s/search?q=%s&format=json&limit=1", nominatimBaseUrl, encodedAddress);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("User-Agent", "SIG-LOG/1.0 (contact: admin@siglog.com)")
                    .header("Accept", "application/json")
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                log.error("Error de Nominatim API, status: {}, body: {}", response.statusCode(), response.body());
                throw new RuntimeException("Servicio de geocodificación no disponible");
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
                throw new IllegalArgumentException("Dirección no encontrada o coordenadas inválidas");
            }
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error al geocodificar dirección: {}", address, e);
            throw new RuntimeException("Servicio de geocodificación no disponible o error de red");
        }
    }

    public Map<String, Object> reverseGeocode(double lat, double lng) {
        log.info("Reverse geocoding: {},{}", lat, lng);
        try {
            String url = String.format(Locale.US, "%s/reverse?lat=%f&lon=%f&format=json", nominatimBaseUrl, lat, lng);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("User-Agent", "SIG-LOG/1.0 (contact: admin@siglog.com)")
                    .header("Accept", "application/json")
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                log.error("Nominatim reverse API error status: {}, body: {}", response.statusCode(), response.body());
                throw new RuntimeException("Servicio de geocodificación no disponible");
            }

            JsonNode root = objectMapper.readTree(response.body());
            if (root.has("display_name")) {
                Map<String, Object> coords = new HashMap<>();
                coords.put("lat", lat);
                coords.put("lng", lng);
                coords.put("displayName", root.get("display_name").asText());
                return coords;
            } else {
                throw new IllegalArgumentException("Dirección no encontrada para las coordenadas proporcionadas");
            }
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error al reverse geocodificar coordenadas: {},{}", lat, lng, e);
            throw new RuntimeException("Servicio de geocodificación no disponible o error de red");
        }
    }


    public Map<String, Object> calculateRoute(double originLat, double originLng, double destLat, double destLng) {
        log.info("Calculando ruta de {},{} a {},{}", originLat, originLng, destLat, destLng);
        try {
            // OSRM coordinates: lon,lat;lon,lat
            String url = String.format(Locale.US, "%s/route/v1/driving/%f,%f;%f,%f?overview=full&geometries=geojson",
                    osrmBaseUrl, originLng, originLat, destLng, destLat);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("User-Agent", "SIG-LOG/1.0 (contact: admin@siglog.com)")
                    .header("Accept", "application/json")
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                log.error("Error de OSRM API, status: {}, body: {}", response.statusCode(), response.body());
                throw new RuntimeException("Servicio de ruteo no disponible");
            }

            JsonNode root = objectMapper.readTree(response.body());
            JsonNode routes = root.get("routes");
            if (routes != null && routes.isArray() && routes.size() > 0) {
                JsonNode routeNode = routes.get(0);
                
                double distanceMeters = routeNode.get("distance").asDouble();
                double durationSeconds = routeNode.get("duration").asDouble();
                JsonNode geometryNode = routeNode.get("geometry");

                double distanceKm = Math.round((distanceMeters / 1000.0) * 100.0) / 100.0;
                int durationMin = (int) Math.round(durationSeconds / 60.0);

                Map<String, Object> result = new HashMap<>();
                result.put("distanceKm", distanceKm);
                result.put("estimatedDurationMin", durationMin);
                result.put("geometry", objectMapper.writeValueAsString(geometryNode));
                result.put("originLat", originLat);
                result.put("originLng", originLng);
                result.put("destinationLat", destLat);
                result.put("destinationLng", destLng);
                result.put("routingProvider", "OSRM");

                return result;
            } else {
                throw new IllegalArgumentException("No se encontró una ruta entre los puntos proporcionados");
            }
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error al calcular ruta de {},{} a {},{}", originLat, originLng, destLat, destLng, e);
            throw new RuntimeException("Servicio de ruteo no disponible o error de red");
        }
    }
}
