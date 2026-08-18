package com.siglog.controllers;

import com.siglog.domain.Route;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.security.services.UserDetailsImpl;
import com.siglog.services.AuditLogService;
import com.siglog.services.RouteService;
import com.siglog.services.RoutingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/routes")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class RouteController {

    private final RouteService routeService;
    private final AuditLogService auditLogService;
    private final RoutingService routingService;

    @GetMapping("/geocode")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<?> geocode(@RequestParam String address) {
        try {
            return ResponseEntity.ok(routingService.geocode(address));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(503).body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/reverse-geocode")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<?> reverseGeocode(@RequestParam double lat, @RequestParam double lng) {
        try {
            return ResponseEntity.ok(routingService.reverseGeocode(lat, lng));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(503).body(Map.of("message", e.getMessage()));
        }
    }


    @GetMapping("/calculate")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<?> calculateRoute(
            @RequestParam(required = false) Double originLat,
            @RequestParam(required = false) Double originLng,
            @RequestParam(required = false) Double destinationLat,
            @RequestParam(required = false) Double destinationLng,
            @RequestParam(required = false) String origin,
            @RequestParam(required = false) String destination) {
        
        try {
            double oLat, oLng, dLat, dLng;
            
            if (originLat != null && originLng != null && destinationLat != null && destinationLng != null) {
                oLat = originLat;
                oLng = originLng;
                dLat = destinationLat;
                dLng = destinationLng;
            } else if (origin != null && !origin.trim().isEmpty() && destination != null && !destination.trim().isEmpty()) {
                Map<String, Object> oCoords = routingService.geocode(origin);
                Map<String, Object> dCoords = routingService.geocode(destination);
                oLat = (Double) oCoords.get("lat");
                oLng = (Double) oCoords.get("lng");
                dLat = (Double) dCoords.get("lat");
                dLng = (Double) dCoords.get("lng");
            } else {
                return ResponseEntity.badRequest().body(Map.of("message", "Debe proporcionar coordenadas (originLat/Lng, destinationLat/Lng) o nombres de origen y destino."));
            }

            return ResponseEntity.ok(routingService.calculateRoute(oLat, oLng, dLat, dLng));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(503).body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<List<Route>> getAllRoutes() {
        return ResponseEntity.ok(routeService.getAllActiveRoutes());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<Route> getRouteById(@PathVariable String id) {
        return routeService.getRouteById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<Route> createRoute(@Valid @RequestBody Route route, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Route createdRoute = routeService.createRoute(route);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "CREATE",
                "ROUTE",
                createdRoute.getId(),
                "Created route from " + createdRoute.getOrigin() + " to " + createdRoute.getDestination()
        );

        return ResponseEntity.ok(createdRoute);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<Route> updateRoute(
            @PathVariable String id,
            @Valid @RequestBody Route routeDetails,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Route updatedRoute = routeService.updateRoute(id, routeDetails);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "UPDATE",
                "ROUTE",
                updatedRoute.getId(),
                "Updated details for route ID: " + id
        );

        return ResponseEntity.ok(updatedRoute);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<?> deleteRoute(@PathVariable String id, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Route route = routeService.getRouteById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ruta no encontrada con ID: " + id));

        routeService.deleteRouteLogically(id);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "DELETE",
                "ROUTE",
                id,
                "Logically deleted route from " + route.getOrigin() + " to " + route.getDestination()
        );

        return ResponseEntity.ok().build();
    }

    @GetMapping("/recommend")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<?> recommendRoute(@RequestParam String origin, @RequestParam String destination) {
        try {
            return ResponseEntity.ok(routeService.recommendRoute(origin, destination));
        } catch (Exception e) {
            log.error("Error al obtener recomendación de ruta", e);
            return ResponseEntity.internalServerError().body(Map.of("message", e.getMessage()));
        }
    }
}
