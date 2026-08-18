package com.siglog.services;

import com.siglog.domain.Vehicle;
import com.siglog.domain.VehicleStatus;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.repositories.VehicleRepository;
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
public class VehicleService {

    private final VehicleRepository vehicleRepository;

    public List<Vehicle> getAllActiveVehicles() {
        log.info("Obteniendo todos los vehículos activos en la flota");
        return vehicleRepository.findAll().stream()
                .filter(Vehicle::isActive)
                .collect(Collectors.toList());
    }

    public List<Vehicle> getAllActiveVehiclesByBranch(String branch) {
        log.info("Obteniendo todos los vehículos activos para la sucursal: {}", branch);
        return vehicleRepository.findAll().stream()
                .filter(v -> v.isActive() && branch.equalsIgnoreCase(v.getBranch()))
                .collect(Collectors.toList());
    }

    public Optional<Vehicle> getVehicleById(String id) {
        log.info("Buscando vehículo con ID: {}", id);
        return vehicleRepository.findById(id)
                .filter(Vehicle::isActive);
    }

    public Vehicle createVehicle(Vehicle vehicle) {
        log.info("Registrando nuevo vehículo con placas: {}", vehicle.getPlate());
        if (vehicleRepository.existsByPlate(vehicle.getPlate())) {
            throw new IllegalArgumentException("Ya existe un vehículo registrado con las placas: " + vehicle.getPlate());
        }
        vehicle.setActive(true);
        vehicle.setCreatedAt(Instant.now());
        if (vehicle.getStatus() == null) {
            vehicle.setStatus(VehicleStatus.AVAILABLE);
        }
        return vehicleRepository.save(vehicle);
    }

    public Vehicle updateVehicle(String id, Vehicle vehicleDetails) {
        log.info("Actualizando datos del vehículo con ID: {}", id);
        Vehicle vehicle = vehicleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Vehículo no encontrado con ID: " + id));

        vehicle.setBrand(vehicleDetails.getBrand());
        vehicle.setModel(vehicleDetails.getModel());
        vehicle.setYear(vehicleDetails.getYear());
        vehicle.setType(vehicleDetails.getType());
        vehicle.setCapacityKg(vehicleDetails.getCapacityKg());
        vehicle.setFuelType(vehicleDetails.getFuelType());
        vehicle.setBranch(vehicleDetails.getBranch());
        vehicle.setPhotos(vehicleDetails.getPhotos());
        
        return vehicleRepository.save(vehicle);
    }

    public Vehicle updateVehicleStatus(String id, VehicleStatus status) {
        log.info("Actualizando estado de operación del vehículo ID: {} a {}", id, status);
        Vehicle vehicle = vehicleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Vehículo no encontrado con ID: " + id));
        vehicle.setStatus(status);
        return vehicleRepository.save(vehicle);
    }

    public Vehicle updateOdometer(String id, Double newOdometerKm) {
        log.info("Registrando kilometraje para vehículo ID: {} de {} km a {} km", id, id, newOdometerKm);
        Vehicle vehicle = vehicleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Vehículo no encontrado con ID: " + id));
        
        if (newOdometerKm < vehicle.getOdometerKm()) {
            throw new IllegalArgumentException("El kilometraje ingresado (" + newOdometerKm + " km) no puede ser menor que el actual (" + vehicle.getOdometerKm() + " km)");
        }
        
        vehicle.setOdometerKm(newOdometerKm);
        return vehicleRepository.save(vehicle);
    }

    public void deleteVehicleLogically(String id) {
        log.info("Eliminando de forma lógica vehículo con ID: {}", id);
        Vehicle vehicle = vehicleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Vehículo no encontrado con ID: " + id));
        vehicle.setActive(false);
        vehicle.setStatus(VehicleStatus.INACTIVE);
        vehicleRepository.save(vehicle);
    }
}
