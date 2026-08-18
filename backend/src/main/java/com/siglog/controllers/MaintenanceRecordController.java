package com.siglog.controllers;

import com.siglog.domain.MaintenanceRecord;
import com.siglog.domain.MaintenanceStatus;
import com.siglog.security.services.UserDetailsImpl;
import com.siglog.services.AuditLogService;
import com.siglog.services.MaintenanceRecordService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/maintenance")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class MaintenanceRecordController {

    private final MaintenanceRecordService maintenanceRecordService;
    private final AuditLogService auditLogService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST')")
    public ResponseEntity<List<MaintenanceRecord>> getAllMaintenanceRecords(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isSupervisor = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_SUPERVISOR"));
        String branch = userDetails.getBranch();

        if (isSupervisor && branch != null && !branch.trim().isEmpty()) {
            return ResponseEntity.ok(maintenanceRecordService.getAllMaintenanceRecordsByBranch(branch));
        }
        return ResponseEntity.ok(maintenanceRecordService.getAllMaintenanceRecords());
    }

    @GetMapping("/vehicle/{vehicleId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<List<MaintenanceRecord>> getMaintenanceByVehicle(@PathVariable String vehicleId) {
        return ResponseEntity.ok(maintenanceRecordService.getMaintenanceRecordsByVehicle(vehicleId));
    }

    /**
     * Returns the maintenance records whose scheduled next-maintenance date is
     * already overdue and still not completed. Supports proactive fleet planning.
     */
    @GetMapping("/overdue")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST')")
    public ResponseEntity<List<MaintenanceRecord>> getOverdueMaintenances() {
        return ResponseEntity.ok(maintenanceRecordService.getOverdueMaintenances());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<MaintenanceRecord> createMaintenanceRecord(
            @Valid @RequestBody MaintenanceRecord record,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        MaintenanceRecord createdRecord = maintenanceRecordService.createMaintenanceRecord(record);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "CREATE_MAINTENANCE",
                "VEHICLE",
                createdRecord.getVehicleId(),
                "Created maintenance schedule of type: " + createdRecord.getType() + " for vehicle ID: " + createdRecord.getVehicleId()
        );

        return ResponseEntity.ok(createdRecord);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<MaintenanceRecord> updateStatus(
            @PathVariable String id,
            @RequestParam MaintenanceStatus status,
            @RequestParam(required = false) String notes,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        MaintenanceRecord updatedRecord = maintenanceRecordService.updateMaintenanceStatus(id, status, notes);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "UPDATE_MAINTENANCE_STATUS",
                "MAINTENANCE_RECORD",
                id,
                "Updated maintenance record status to: " + status.name() + " for vehicle ID: " + updatedRecord.getVehicleId() + (notes != null ? ". Notes: " + notes : "")
        );

        return ResponseEntity.ok(updatedRecord);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<?> deleteMaintenanceRecord(@PathVariable String id, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        maintenanceRecordService.deleteMaintenanceRecord(id);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "DELETE_MAINTENANCE",
                "MAINTENANCE_RECORD",
                id,
                "Deleted maintenance record ID: " + id
        );

        return ResponseEntity.ok().build();
    }
}
