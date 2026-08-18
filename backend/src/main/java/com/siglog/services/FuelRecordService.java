package com.siglog.services;

import com.siglog.domain.FuelRecord;
import com.siglog.domain.Vehicle;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.repositories.FuelRecordRepository;
import com.siglog.repositories.VehicleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class FuelRecordService {

    private final FuelRecordRepository fuelRecordRepository;
    private final VehicleRepository vehicleRepository;

    public List<FuelRecord> getAllFuelRecords() {
        log.info("Obteniendo todos los registros de combustible");
        return fuelRecordRepository.findAll();
    }

    public List<FuelRecord> getFuelRecordsByVehicle(String vehicleId) {
        log.info("Obteniendo registros de combustible para el vehículo: {}", vehicleId);
        return fuelRecordRepository.findByVehicleIdOrderByOdometerKmDesc(vehicleId);
    }

    public FuelRecord createFuelRecord(FuelRecord record) {
        log.info("Registrando recarga de combustible para el vehículo: {}", record.getVehicleId());
        
        Vehicle vehicle = vehicleRepository.findById(record.getVehicleId())
                .orElseThrow(() -> new ResourceNotFoundException("Vehículo no encontrado con ID: " + record.getVehicleId()));

        if (record.getOdometerKm() < vehicle.getOdometerKm()) {
            throw new IllegalArgumentException("El kilometraje ingresado (" + record.getOdometerKm() + " km) no puede ser menor que el actual del vehículo (" + vehicle.getOdometerKm() + " km)");
        }

        if (record.getDate() == null) {
            record.setDate(Instant.now());
        }

        if (record.getStatus() == null) {
            record.setStatus("PENDING");
        }

        // Calculate efficiency draft
        Double previousOdometer = vehicle.getOdometerKm();
        Double distance = record.getOdometerKm() - previousOdometer;
        if (distance > 0 && record.getLiters() > 0) {
            record.setFuelEfficiency(distance / record.getLiters());
        } else {
            record.setFuelEfficiency(5.0); // Fallback standard efficiency (5.0 km/L)
        }

        // If the record is created as APPROVED (e.g. by admin/supervisor), update vehicle odometer
        if ("APPROVED".equals(record.getStatus())) {
            FuelRecord savedRecord = fuelRecordRepository.save(record);
            vehicle.setOdometerKm(record.getOdometerKm());
            vehicleRepository.save(vehicle);
            return savedRecord;
        }

        return fuelRecordRepository.save(record);
    }

    public List<FuelRecord> getFuelRecordsByOperator(String operatorId) {
        log.info("Obteniendo registros de combustible para el operador: {}", operatorId);
        return fuelRecordRepository.findByOperatorId(operatorId);
    }

    @org.springframework.transaction.annotation.Transactional
    public FuelRecord updateFuelRecordStatus(String id, String status, String rejectionReason) {
        log.info("Actualizando estado de recarga {} a {}", id, status);
        FuelRecord record = fuelRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Registro de combustible no encontrado con ID: " + id));

        if (!"PENDING".equals(record.getStatus())) {
            throw new IllegalStateException("El registro no se encuentra en estado PENDIENTE");
        }

        record.setStatus(status);
        if ("APPROVED".equals(status)) {
            Vehicle vehicle = vehicleRepository.findById(record.getVehicleId())
                    .orElseThrow(() -> new ResourceNotFoundException("Vehículo no encontrado con ID: " + record.getVehicleId()));

            if (record.getOdometerKm() < vehicle.getOdometerKm()) {
                throw new IllegalArgumentException("El kilometraje ingresado (" + record.getOdometerKm() + " km) no puede ser menor que el actual del vehículo (" + vehicle.getOdometerKm() + " km)");
            }

            // Calculate efficiency
            Double previousOdometer = vehicle.getOdometerKm();
            Double distance = record.getOdometerKm() - previousOdometer;
            if (distance > 0 && record.getLiters() > 0) {
                record.setFuelEfficiency(distance / record.getLiters());
            } else {
                record.setFuelEfficiency(5.0);
            }

            // Update vehicle odometer
            vehicle.setOdometerKm(record.getOdometerKm());
            vehicleRepository.save(vehicle);
        } else if ("REJECTED".equals(status)) {
            record.setRejectionReason(rejectionReason);
        }

        return fuelRecordRepository.save(record);
    }

    public void deleteFuelRecord(String id) {
        log.info("Eliminando registro de combustible: {}", id);
        fuelRecordRepository.deleteById(id);
    }
}
