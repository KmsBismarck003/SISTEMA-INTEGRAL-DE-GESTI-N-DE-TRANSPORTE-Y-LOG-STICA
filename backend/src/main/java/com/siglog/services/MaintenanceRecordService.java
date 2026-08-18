package com.siglog.services;

import com.siglog.domain.MaintenanceRecord;
import com.siglog.domain.MaintenanceStatus;
import com.siglog.domain.Vehicle;
import com.siglog.domain.VehicleStatus;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.repositories.MaintenanceRecordRepository;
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
public class MaintenanceRecordService {

    private final MaintenanceRecordRepository maintenanceRecordRepository;
    private final VehicleRepository vehicleRepository;

    public List<MaintenanceRecord> getAllMaintenanceRecords() {
        log.info("Obteniendo todos los registros de mantenimiento");
        return maintenanceRecordRepository.findAll();
    }

    public List<MaintenanceRecord> getAllMaintenanceRecordsByBranch(String branch) {
        log.info("Obteniendo todos los registros de mantenimiento para la sucursal: {}", branch);
        java.util.Set<String> vehicleIds = vehicleRepository.findAll().stream()
                .filter(v -> branch.equalsIgnoreCase(v.getBranch()))
                .map(Vehicle::getId)
                .collect(java.util.stream.Collectors.toSet());

        return maintenanceRecordRepository.findAll().stream()
                .filter(r -> vehicleIds.contains(r.getVehicleId()))
                .toList();
    }

    public List<MaintenanceRecord> getMaintenanceRecordsByVehicle(String vehicleId) {
        log.info("Obteniendo registros de mantenimiento para el vehículo: {}", vehicleId);
        return maintenanceRecordRepository.findByVehicleId(vehicleId);
    }

    public MaintenanceRecord createMaintenanceRecord(MaintenanceRecord record) {
        log.info("Creando registro de mantenimiento para vehículo: {}", record.getVehicleId());
        
        Vehicle vehicle = vehicleRepository.findById(record.getVehicleId())
                .orElseThrow(() -> new ResourceNotFoundException("Vehículo no encontrado con ID: " + record.getVehicleId()));

        if (record.getDate() == null) {
            record.setDate(Instant.now());
        }

        // Adjust vehicle status based on maintenance status
        if (record.getStatus() == MaintenanceStatus.SCHEDULED) {
            vehicle.setStatus(VehicleStatus.MAINTENANCE);
            vehicleRepository.save(vehicle);
        }

        return maintenanceRecordRepository.save(record);
    }

    public MaintenanceRecord updateMaintenanceStatus(String id, MaintenanceStatus status, String notes) {
        log.info("Actualizando estado de mantenimiento ID: {} a {}", id, status);
        MaintenanceRecord record = maintenanceRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Registro de mantenimiento no encontrado con ID: " + id));

        record.setStatus(status);
        if (notes != null) {
            record.setNotes(notes);
        }
        MaintenanceRecord savedRecord = maintenanceRecordRepository.save(record);

        // If completed, set vehicle back to AVAILABLE
        if (status == MaintenanceStatus.COMPLETED) {
            Vehicle vehicle = vehicleRepository.findById(record.getVehicleId())
                    .orElseThrow(() -> new ResourceNotFoundException("Vehículo no encontrado con ID: " + record.getVehicleId()));
            vehicle.setStatus(VehicleStatus.AVAILABLE);
            vehicleRepository.save(vehicle);
        }

        return savedRecord;
    }

    public MaintenanceRecord updateMaintenanceStatus(String id, MaintenanceStatus status) {
        return updateMaintenanceStatus(id, status, null);
    }

    public List<MaintenanceRecord> getOverdueMaintenances() {
        log.info("Buscando mantenimientos vencidos");
        return maintenanceRecordRepository.findByNextMaintenanceDateBeforeAndStatus(Instant.now(), MaintenanceStatus.SCHEDULED);
    }

    public void deleteMaintenanceRecord(String id) {
        log.info("Eliminando registro de mantenimiento: {}", id);
        maintenanceRecordRepository.deleteById(id);
    }
}
