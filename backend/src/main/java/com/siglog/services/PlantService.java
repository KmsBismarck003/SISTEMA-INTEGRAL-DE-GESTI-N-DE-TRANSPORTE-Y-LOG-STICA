package com.siglog.services;

import com.siglog.domain.Plant;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.repositories.PlantRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PlantService {

    private final PlantRepository plantRepository;

    public List<Plant> getAllActivePlants() {
        log.info("Obteniendo todas las plantas activas");
        return plantRepository.findAll().stream()
                .filter(Plant::isActive)
                .collect(Collectors.toList());
    }

    public List<Plant> getAllPlants() {
        log.info("Obteniendo todas las plantas (activas e inactivas)");
        return plantRepository.findAll();
    }

    public Optional<Plant> getPlantById(String id) {
        log.info("Buscando planta por ID: {}", id);
        return plantRepository.findById(id);
    }

    public Plant createPlant(Plant plant) {
        log.info("Registrando nueva planta: {}", plant.getName());
        if (plantRepository.existsByName(plant.getName())) {
            throw new IllegalArgumentException("Ya existe una planta con el nombre: " + plant.getName());
        }
        if (plantRepository.existsByCode(plant.getCode())) {
            throw new IllegalArgumentException("Ya existe una planta con el código: " + plant.getCode());
        }
        plant.setActive(true);
        plant.setCreatedAt(Instant.now());
        plant.setUpdatedAt(Instant.now());
        return plantRepository.save(plant);
    }

    public Plant updatePlant(String id, Plant plantDetails) {
        log.info("Actualizando datos de la planta con ID: {}", id);
        Plant plant = plantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Planta no encontrada con ID: " + id));

        // Check name uniqueness if changed
        if (!plant.getName().equals(plantDetails.getName()) && plantRepository.existsByName(plantDetails.getName())) {
            throw new IllegalArgumentException("Ya existe una planta con el nombre: " + plantDetails.getName());
        }
        // Check code uniqueness if changed
        if (!plant.getCode().equals(plantDetails.getCode()) && plantRepository.existsByCode(plantDetails.getCode())) {
            throw new IllegalArgumentException("Ya existe una planta con el código: " + plantDetails.getCode());
        }

        plant.setName(plantDetails.getName());
        plant.setCode(plantDetails.getCode());
        plant.setCity(plantDetails.getCity());
        plant.setState(plantDetails.getState());
        plant.setAddress(plantDetails.getAddress());
        plant.setUpdatedAt(Instant.now());
        
        return plantRepository.save(plant);
    }

    public void deletePlantLogically(String id) {
        log.info("Desactivando (borrado lógico) de la planta con ID: {}", id);
        Plant plant = plantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Planta no encontrada con ID: " + id));
        plant.setActive(false);
        plant.setUpdatedAt(Instant.now());
        plant.setAddress(plant.getAddress() + " (Inactiva)");
        plantRepository.save(plant);
    }
}
