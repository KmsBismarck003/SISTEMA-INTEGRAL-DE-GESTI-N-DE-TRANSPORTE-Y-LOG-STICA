package com.siglog.controllers;

import com.siglog.domain.Operator;
import com.siglog.domain.OperatorStatus;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.security.services.UserDetailsImpl;
import com.siglog.services.AuditLogService;
import com.siglog.services.OperatorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/operators")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class OperatorController {

    private final OperatorService operatorService;
    private final AuditLogService auditLogService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<List<Operator>> getAllOperators(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isSupervisor = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_SUPERVISOR"));
        String branch = userDetails.getBranch();

        if (isSupervisor && branch != null && !branch.trim().isEmpty()) {
            return ResponseEntity.ok(operatorService.getAllActiveOperatorsByBranch(branch));
        }
        return ResponseEntity.ok(operatorService.getAllActiveOperators());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<Operator> getOperatorById(@PathVariable String id) {
        return operatorService.getOperatorById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<Operator> createOperator(@Valid @RequestBody Operator operator, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Operator createdOperator = operatorService.createOperator(operator);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "CREATE",
                "OPERATOR",
                createdOperator.getId(),
                "Registered operator driver: " + createdOperator.getName()
        );

        return ResponseEntity.ok(createdOperator);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<Operator> updateOperator(
            @PathVariable String id,
            @Valid @RequestBody Operator operatorDetails,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Operator updatedOperator = operatorService.updateOperator(id, operatorDetails);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "UPDATE",
                "OPERATOR",
                updatedOperator.getId(),
                "Updated details for operator driver: " + updatedOperator.getName()
        );

        return ResponseEntity.ok(updatedOperator);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<Operator> updateOperatorStatus(
            @PathVariable String id,
            @RequestParam OperatorStatus status,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Operator updatedOperator = operatorService.updateOperatorStatus(id, status);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "UPDATE_STATUS",
                "OPERATOR",
                id,
                "Updated operator status to: " + status.name() + " for operator: " + updatedOperator.getName()
        );

        return ResponseEntity.ok(updatedOperator);
    }

    @PutMapping("/{id}/link-user")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Operator> linkUser(
            @PathVariable String id,
            @RequestParam String userId,
            Authentication authentication) {

        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Operator updatedOperator = operatorService.linkUser(id, userId);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "LINK_USER",
                "OPERATOR",
                updatedOperator.getId(),
                "Linked user ID " + userId + " to operator: " + updatedOperator.getName()
        );

        return ResponseEntity.ok(updatedOperator);
    }

    @PutMapping("/{id}/unlink-user")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Operator> unlinkUser(@PathVariable String id, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Operator updatedOperator = operatorService.unlinkUser(id);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "UNLINK_USER",
                "OPERATOR",
                updatedOperator.getId(),
                "Unlinked user from operator: " + updatedOperator.getName()
        );

        return ResponseEntity.ok(updatedOperator);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<?> deleteOperator(@PathVariable String id, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Operator operator = operatorService.getOperatorById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Operador no encontrado con ID: " + id));

        operatorService.deleteOperatorLogically(id);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "DELETE",
                "OPERATOR",
                id,
                "Logically deleted operator driver: " + operator.getName()
        );

        return ResponseEntity.ok().build();
    }
}
