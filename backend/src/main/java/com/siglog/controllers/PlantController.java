package com.siglog.controllers;

import com.siglog.domain.Plant;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.security.services.UserDetailsImpl;
import com.siglog.services.AuditLogService;
import com.siglog.services.PlantService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/plants")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class PlantController {

    private final PlantService plantService;
    private final AuditLogService auditLogService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<List<Plant>> getAllPlants() {
        return ResponseEntity.ok(plantService.getAllActivePlants());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR', 'ANALYST', 'OPERATOR')")
    public ResponseEntity<Plant> getPlantById(@PathVariable String id) {
        return plantService.getPlantById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Plant> createPlant(@Valid @RequestBody Plant plant, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Plant createdPlant = plantService.createPlant(plant);
        
        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "CREATE",
                "PLANT",
                createdPlant.getId(),
                "Registered plant named: " + createdPlant.getName()
        );

        return ResponseEntity.ok(createdPlant);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Plant> updatePlant(
            @PathVariable String id,
            @Valid @RequestBody Plant plantDetails,
            Authentication authentication) {
        
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Plant updatedPlant = plantService.updatePlant(id, plantDetails);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "UPDATE",
                "PLANT",
                updatedPlant.getId(),
                "Updated details for plant: " + updatedPlant.getName()
        );

        return ResponseEntity.ok(updatedPlant);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deletePlant(@PathVariable String id, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        
        Plant plant = plantService.getPlantById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Planta no encontrada con ID: " + id));

        plantService.deletePlantLogically(id);

        auditLogService.logAction(
                userDetails.getId(),
                userDetails.getUsername(),
                "DELETE",
                "PLANT",
                id,
                "Logically deleted plant: " + plant.getName()
        );

        return ResponseEntity.ok().build();
    }
}
