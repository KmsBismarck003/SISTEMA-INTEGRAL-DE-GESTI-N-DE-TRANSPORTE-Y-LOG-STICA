package com.siglog.controllers;

import com.siglog.domain.FuelRecord;
import com.siglog.domain.Operator;
import com.siglog.security.services.UserDetailsImpl;
import com.siglog.services.AuditLogService;
import com.siglog.services.FuelRecordService;
import com.siglog.services.OperatorResolver;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fuel")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class FuelRecordController {

    private final FuelRecordService fuelRecordService;
    private final AuditLogService auditLogService;
    private final OperatorResolver operatorResolver;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<List<FuelRecord>> getAllFuelRecords(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isOperator = operatorResolver.isOperatorUser(userDetails);

        if (isOperator) {
            Operator operator = operatorResolver.requireCurrentOperator(userDetails);
            return ResponseEntity.ok(fuelRecordService.getFuelRecordsByOperator(operator.getId()));
        }

        return ResponseEntity.ok(fuelRecordService.getAllFuelRecords());
    }

    @GetMapping("/vehicle/{vehicleId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<List<FuelRecord>> getFuelByVehicle(@PathVariable String vehicleId, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isOperator = operatorResolver.isOperatorUser(userDetails);

        List<FuelRecord> records = fuelRecordService.getFuelRecordsByVehicle(vehicleId);

        // An operator may only consult fuel records of their own vehicle; hide other operators' records
        if (isOperator) {
            Operator operator = operatorResolver.requireCurrentOperator(userDetails);
            records = records.stream()
                    .filter(r -> r.getOperatorId() != null && r.getOperatorId().equals(operator.getId()))
                    .toList();
        }

        return ResponseEntity.ok(records);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'OPERATOR')")
    public ResponseEntity<FuelRecord> createFuelRecord(
            @Valid @RequestBody FuelRecord record,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isOperator = operatorResolver.isOperatorUser(userDetails);

        if (isOperator) {
            Operator operator = operatorResolver.requireCurrentOperator(userDetails);
            record.setOperatorId(operator.getId());
            record.setStatus("PENDING");
        } else {
            if (record.getStatus() == null) {
                record.setStatus("APPROVED");
            }
        }

        FuelRecord createdRecord = fuelRecordService.createFuelRecord(record);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "CREATE_FUEL_LOG",
                "VEHICLE",
                createdRecord.getVehicleId(),
                "Recorded fuel reload of " + createdRecord.getLiters() + "L (Cost: $" + createdRecord.getCost() + ") with status: " + createdRecord.getStatus() + " for vehicle ID: " + createdRecord.getVehicleId()
        );

        return ResponseEntity.ok(createdRecord);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<FuelRecord> updateFuelRecordStatus(
            @PathVariable String id,
            @RequestParam String status,
            @RequestParam(required = false) String rejectionReason,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        FuelRecord updatedRecord = fuelRecordService.updateFuelRecordStatus(id, status, rejectionReason);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "UPDATE_FUEL_STATUS",
                "FUEL_LOG",
                id,
                "Updated fuel record status to " + status + ("REJECTED".equals(status) ? " Reason: " + rejectionReason : "")
        );

        return ResponseEntity.ok(updatedRecord);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<?> deleteFuelRecord(@PathVariable String id, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        fuelRecordService.deleteFuelRecord(id);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "DELETE_FUEL_LOG",
                "FUEL_LOG",
                id,
                "Deleted fuel record ID: " + id
        );

        return ResponseEntity.ok().build();
    }
}
