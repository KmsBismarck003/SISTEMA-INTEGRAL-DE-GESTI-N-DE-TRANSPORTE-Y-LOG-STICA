package com.siglog.controllers;

import com.siglog.domain.Delivery;
import com.siglog.domain.DeliveryStatus;
import com.siglog.domain.Operator;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.security.services.UserDetailsImpl;
import com.siglog.services.AuditLogService;
import com.siglog.services.DeliveryService;
import com.siglog.services.OperatorResolver;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/deliveries")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class DeliveryController {

    private final DeliveryService deliveryService;
    private final OperatorResolver operatorResolver;
    private final AuditLogService auditLogService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<List<Delivery>> getAllDeliveries(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isOperator = operatorResolver.isOperatorUser(userDetails);

        if (isOperator) {
            Operator operator = operatorResolver.requireCurrentOperator(userDetails);
            return ResponseEntity.ok(deliveryService.getDeliveriesByOperator(operator.getId()));
        }

        boolean isSupervisor = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_SUPERVISOR"));
        String branch = userDetails.getBranch();

        if (isSupervisor && branch != null && !branch.trim().isEmpty()) {
            return ResponseEntity.ok(deliveryService.getAllDeliveriesByBranch(branch));
        }

        return ResponseEntity.ok(deliveryService.getAllDeliveries());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<Delivery> getDeliveryById(@PathVariable String id, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isOperator = operatorResolver.isOperatorUser(userDetails);

        Delivery delivery = deliveryService.getDeliveryById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Despacho no encontrado con ID: " + id));

        if (isOperator) {
            Operator operator = operatorResolver.requireCurrentOperator(userDetails);

            if (!delivery.getOperatorId().equals(operator.getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        }

        return ResponseEntity.ok(delivery);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<Delivery> createDelivery(@Valid @RequestBody Delivery delivery, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isSupervisor = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_SUPERVISOR"));
        String branch = isSupervisor ? userDetails.getBranch() : null;

        Delivery createdDelivery = deliveryService.createDelivery(delivery, branch);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "CREATE",
                "DELIVERY",
                createdDelivery.getId(),
                "Created delivery assigned to operator ID: " + createdDelivery.getOperatorId()
        );

        return ResponseEntity.ok(createdDelivery);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<Delivery> updateDelivery(
            @PathVariable String id,
            @Valid @RequestBody Delivery deliveryDetails,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isSupervisor = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_SUPERVISOR"));
        String branch = isSupervisor ? userDetails.getBranch() : null;

        Delivery updatedDelivery = deliveryService.updateDelivery(id, deliveryDetails, branch);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "UPDATE",
                "DELIVERY",
                updatedDelivery.getId(),
                "Updated logistics details for delivery ID: " + id
        );

        return ResponseEntity.ok(updatedDelivery);
    }

    @GetMapping("/{id}/timeline")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<List<com.siglog.domain.AuditLog>> getDeliveryTimeline(@PathVariable String id) {
        deliveryService.getDeliveryById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Despacho no encontrado con ID: " + id));
        return ResponseEntity.ok(auditLogService.getTimeline("DELIVERY", id));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'OPERATOR')")
    public ResponseEntity<Delivery> updateDeliveryStatus(
            @PathVariable String id,
            @RequestParam DeliveryStatus status,
            @RequestParam(required = false) String incident,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isOperator = operatorResolver.isOperatorUser(userDetails);

        if (isOperator) {
            Operator operator = operatorResolver.requireCurrentOperator(userDetails);
            Delivery delivery = deliveryService.getDeliveryById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Despacho no encontrado con ID: " + id));

            if (!delivery.getOperatorId().equals(operator.getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        }

        Delivery updatedDelivery = deliveryService.updateDeliveryStatus(id, status, incident);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "UPDATE_STATUS",
                "DELIVERY",
                id,
                "Updated delivery status to: " + status.name() + (incident != null ? " with incident: " + incident : "")
        );

        return ResponseEntity.ok(updatedDelivery);
    }

    @lombok.Data
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    public static class ConfirmDeliveryRequest {
        private Boolean arrivedOk;
        private String evidence;
        private String notes;
    }

    @PutMapping("/{id}/confirm")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'OPERATOR')")
    public ResponseEntity<Delivery> confirmDelivery(
            @PathVariable String id,
            @RequestBody ConfirmDeliveryRequest request,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isOperator = operatorResolver.isOperatorUser(userDetails);

        if (isOperator) {
            Operator operator = operatorResolver.requireCurrentOperator(userDetails);
            Delivery delivery = deliveryService.getDeliveryById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Despacho no encontrado con ID: " + id));

            if (!delivery.getOperatorId().equals(operator.getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        }

        Delivery updatedDelivery = deliveryService.confirmDelivery(id, request.getArrivedOk(), request.getEvidence(), request.getNotes());

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "CONFIRM_DELIVERY",
                "DELIVERY",
                id,
                "Confirmed delivery. Arrived well: " + request.getArrivedOk()
        );

        return ResponseEntity.ok(updatedDelivery);
    }

    @PostMapping("/{id}/incidents")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'OPERATOR')")
    public ResponseEntity<Delivery> reportIncident(
            @PathVariable String id,
            @Valid @RequestBody com.siglog.domain.Incident incident,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isOperator = operatorResolver.isOperatorUser(userDetails);

        if (isOperator) {
            Operator operator = operatorResolver.requireCurrentOperator(userDetails);
            Delivery delivery = deliveryService.getDeliveryById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Despacho no encontrado con ID: " + id));

            if (!delivery.getOperatorId().equals(operator.getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        }

        Delivery updatedDelivery = deliveryService.reportIncident(id, incident);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "REPORT_INCIDENT",
                "DELIVERY",
                id,
                "Reported incident: " + incident.getType() + " - " + incident.getDescription() + (Boolean.TRUE.equals(incident.getVehicleDamage()) ? " (VEHICLE DAMAGE REPORTED)" : "")
);

        return ResponseEntity.ok(updatedDelivery);
    }
}

