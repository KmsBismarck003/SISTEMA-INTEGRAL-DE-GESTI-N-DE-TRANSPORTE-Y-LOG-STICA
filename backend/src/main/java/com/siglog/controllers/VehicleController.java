package com.siglog.controllers;

import com.siglog.domain.Vehicle;
import com.siglog.domain.VehicleStatus;
import com.siglog.dto.VehicleOperationsHistory;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.security.services.UserDetailsImpl;
import com.siglog.services.AuditLogService;
import com.siglog.services.VehicleOperationsService;
import com.siglog.services.VehicleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/vehicles")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class VehicleController {

    private final VehicleService vehicleService;
    private final VehicleOperationsService vehicleOperationsService;
    private final AuditLogService auditLogService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<List<Vehicle>> getAllVehicles(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isSupervisor = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_SUPERVISOR"));
        String branch = userDetails.getBranch();

        if (isSupervisor && branch != null && !branch.trim().isEmpty()) {
            return ResponseEntity.ok(vehicleService.getAllActiveVehiclesByBranch(branch));
        }
        return ResponseEntity.ok(vehicleService.getAllActiveVehicles());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<Vehicle> getVehicleById(@PathVariable String id) {
        return vehicleService.getVehicleById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Returns the consolidated operational history of a vehicle: its deliveries,
     * fuel records, maintenance records and precomputed business totals.
     */
    @GetMapping("/{id}/operations")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<VehicleOperationsHistory> getVehicleOperations(@PathVariable String id) {
        return ResponseEntity.ok(vehicleOperationsService.getHistory(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<Vehicle> createVehicle(@Valid @RequestBody Vehicle vehicle, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Vehicle createdVehicle = vehicleService.createVehicle(vehicle);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "CREATE",
                "VEHICLE",
                createdVehicle.getId(),
                "Registered fleet vehicle plate: " + createdVehicle.getPlate()
        );

        return ResponseEntity.ok(createdVehicle);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<Vehicle> updateVehicle(
            @PathVariable String id,
            @Valid @RequestBody Vehicle vehicleDetails,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Vehicle updatedVehicle = vehicleService.updateVehicle(id, vehicleDetails);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "UPDATE",
                "VEHICLE",
                updatedVehicle.getId(),
                "Updated details for vehicle plate: " + updatedVehicle.getPlate()
        );

        return ResponseEntity.ok(updatedVehicle);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<Vehicle> updateVehicleStatus(
            @PathVariable String id,
            @RequestParam VehicleStatus status,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Vehicle updatedVehicle = vehicleService.updateVehicleStatus(id, status);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "UPDATE_STATUS",
                "VEHICLE",
                id,
                "Updated status to: " + status.name() + " for vehicle: " + updatedVehicle.getPlate()
        );

        return ResponseEntity.ok(updatedVehicle);
    }

    @PutMapping("/{id}/odometer")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<Vehicle> updateVehicleOdometer(
            @PathVariable String id,
            @RequestParam Double odometerKm,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Vehicle updatedVehicle = vehicleService.updateOdometer(id, odometerKm);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "UPDATE_ODOMETER",
                "VEHICLE",
                id,
                "Updated odometer reading to: " + odometerKm + " km for vehicle: " + updatedVehicle.getPlate()
        );

        return ResponseEntity.ok(updatedVehicle);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<?> deleteVehicle(@PathVariable String id, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Vehicle vehicle = vehicleService.getVehicleById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Vehículo no encontrado con ID: " + id));

        vehicleService.deleteVehicleLogically(id);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "DELETE",
                "VEHICLE",
                id,
                "Logically deleted vehicle plate: " + vehicle.getPlate()
        );

        return ResponseEntity.ok().build();
    }
}
