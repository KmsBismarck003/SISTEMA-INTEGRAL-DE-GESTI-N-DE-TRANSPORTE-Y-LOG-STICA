package com.siglog.controllers;

import com.siglog.domain.Client;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.security.services.UserDetailsImpl;
import com.siglog.services.AuditLogService;
import com.siglog.services.ClientService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/clients")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class ClientController {

    private final ClientService clientService;
    private final AuditLogService auditLogService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<List<Client>> getAllClients() {
        return ResponseEntity.ok(clientService.getAllActiveClients());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<Client> getClientById(@PathVariable String id) {
        return clientService.getClientById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<Client> createClient(@Valid @RequestBody Client client, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Client createdClient = clientService.createClient(client);
        
        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "CREATE",
                "CLIENT",
                createdClient.getId(),
                "Registered client named: " + createdClient.getName()
        );

        return ResponseEntity.ok(createdClient);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<Client> updateClient(
            @PathVariable String id,
            @Valid @RequestBody Client clientDetails,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Client updatedClient = clientService.updateClient(id, clientDetails);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "UPDATE",
                "CLIENT",
                updatedClient.getId(),
                "Updated details for client: " + updatedClient.getName()
        );

        return ResponseEntity.ok(updatedClient);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    public ResponseEntity<?> deleteClient(@PathVariable String id, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        
        // Fetch to get name for audit log before delete
        Client client = clientService.getClientById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado con ID: " + id));

        clientService.deleteClientLogically(id);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "DELETE",
                "CLIENT",
                id,
                "Logically deleted client: " + client.getName()
        );

        return ResponseEntity.ok().build();
    }
}
