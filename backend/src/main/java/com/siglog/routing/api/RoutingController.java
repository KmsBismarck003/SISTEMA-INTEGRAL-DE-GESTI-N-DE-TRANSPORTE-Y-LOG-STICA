package com.siglog.routing.api;

import com.siglog.routing.application.RoutingApplicationService;
import com.siglog.routing.domain.RouteAlternative;
import com.siglog.routing.domain.RouteRecommendation;
import com.siglog.security.services.UserDetailsImpl;
import com.siglog.services.AuditLogService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/routing")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class RoutingController {

    private final RoutingApplicationService routingApplicationService;
    private final AuditLogService auditLogService;

    @Data
    public static class RouteCalculateRequest {
        private String origin;
        private String destination;
        private String vehicleId;
    }

    @Data
    public static class RouteRecommendRequest {
        private String origin;
        private String destination;
        private String deliveryId;
        private String vehicleId;
        private String operatorId;
    }

    @PostMapping("/calculate")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<?> calculateAlternatives(@RequestBody RouteCalculateRequest request) {
        log.info("API: POST /api/routing/calculate from '{}' to '{}'", request.getOrigin(), request.getDestination());
        try {
            if (request.getOrigin() == null || request.getOrigin().trim().isEmpty() ||
                request.getDestination() == null || request.getDestination().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "El origen y el destino son campos obligatorios."));
            }
            List<RouteAlternative> alternatives = routingApplicationService.calculateOnly(
                    request.getOrigin(), request.getDestination(), request.getVehicleId());
            return ResponseEntity.ok(alternatives);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            log.error("Error en calculateAlternatives: ", e);
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/recommend")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<?> recommendRoute(@RequestBody RouteRecommendRequest request, Authentication authentication) {
        log.info("API: POST /api/routing/recommend from '{}' to '{}'", request.getOrigin(), request.getDestination());
        try {
            if (request.getOrigin() == null || request.getOrigin().trim().isEmpty() ||
                request.getDestination() == null || request.getDestination().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "El origen y el destino son campos obligatorios."));
            }
            UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
            RouteRecommendation rec = routingApplicationService.recommendRoute(
                    request.getOrigin(), request.getDestination(),
                    request.getDeliveryId(), request.getVehicleId(),
                    request.getOperatorId(), userDetails.getUsername());
            
            auditLogService.logAction(
                    userDetails.getId(),
                    userDetails.getUsername(),
                    "ROUTE_RECOMMEND",
                    "ROUTE_RECOMMENDATION",
                    rec.getId(),
                    "Generated route recommendation for " + request.getOrigin() + " -> " + request.getDestination()
            );

            return ResponseEntity.ok(rec);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            log.error("Error en recommendRoute: ", e);
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/recommendations/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<?> getRecommendationById(@PathVariable String id) {
        log.info("API: GET /api/routing/recommendations/{}", id);
        try {
            return ResponseEntity.ok(routingApplicationService.getRecommendationById(id));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/recommendations/{id}/accept")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<?> acceptRecommendation(
            @PathVariable String id, 
            @RequestParam int alternativeIndex, 
            Authentication authentication) {
        log.info("API: POST /api/routing/recommendations/{}/accept?alternativeIndex={}", id, alternativeIndex);
        try {
            UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
            RouteRecommendation rec = routingApplicationService.acceptRecommendation(id, alternativeIndex, userDetails.getUsername());
            
            auditLogService.logAction(
                    userDetails.getId(),
                    userDetails.getUsername(),
                    "ACCEPT",
                    "ROUTE_RECOMMENDATION",
                    id,
                    "Accepted route alternative index: " + alternativeIndex
            );

            return ResponseEntity.ok(rec);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            log.error("Error en acceptRecommendation: ", e);
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/recommendations/{id}/reject")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<?> rejectRecommendation(@PathVariable String id, Authentication authentication) {
        log.info("API: POST /api/routing/recommendations/{}/reject", id);
        try {
            UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
            RouteRecommendation rec = routingApplicationService.rejectRecommendation(id, userDetails.getUsername());

            auditLogService.logAction(
                    userDetails.getId(),
                    userDetails.getUsername(),
                    "REJECT",
                    "ROUTE_RECOMMENDATION",
                    id,
                    "Rejected route recommendation"
            );

            return ResponseEntity.ok(rec);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            log.error("Error en rejectRecommendation: ", e);
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/history")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<?> getHistory() {
        log.info("API: GET /api/routing/history");
        try {
            return ResponseEntity.ok(routingApplicationService.getHistory());
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/deliveries/{deliveryId}/results")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<?> getDeliveryResults(@PathVariable String deliveryId) {
        log.info("API: GET /api/routing/deliveries/{}/results", deliveryId);
        try {
            return ResponseEntity.ok(routingApplicationService.getDeliveryResults(deliveryId));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("message", e.getMessage()));
        }
    }
}
