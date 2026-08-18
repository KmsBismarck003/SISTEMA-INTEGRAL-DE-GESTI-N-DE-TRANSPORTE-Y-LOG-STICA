package com.siglog.services;

import com.siglog.domain.Delivery;
import com.siglog.domain.DeliveryStatus;
import com.siglog.domain.FuelRecord;
import com.siglog.domain.MaintenanceRecord;
import com.siglog.domain.Vehicle;
import com.siglog.dto.VehicleOperationsHistory;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.repositories.DeliveryRepository;
import com.siglog.repositories.FuelRecordRepository;
import com.siglog.repositories.MaintenanceRecordRepository;
import com.siglog.repositories.VehicleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

/**
 * Composes the full operational history of a fleet vehicle.
 *
 * <p>This service follows the Single Responsibility Principle: it is the only
 * place that knows how to join deliveries, fuel records and maintenance records
 * for a vehicle. It is deliberately isolated from the CRUD services so that the
 * existing endpoints are not coupled to this read-only projection.</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class VehicleOperationsService {

    private final VehicleRepository vehicleRepository;
    private final DeliveryRepository deliveryRepository;
    private final FuelRecordRepository fuelRecordRepository;
    private final MaintenanceRecordRepository maintenanceRecordRepository;

    private static final Set<DeliveryStatus> DELIVERED_STATES = Set.of(
            DeliveryStatus.ENTREGADO, DeliveryStatus.COMPLETADO
    );

    /**
     * Builds the consolidated operational history for a given vehicle.
     *
     * @param vehicleId the vehicle identifier
     * @return a flat, read-only projection with deliveries, fuel, maintenance and totals
     * @throws ResourceNotFoundException if the vehicle does not exist
     */
    public VehicleOperationsHistory getHistory(String vehicleId) {
        log.info("Componiendo historial de operaciones para el vehículo ID: {}", vehicleId);
        Vehicle vehicle = vehicleRepository.findById(vehicleId)
                .orElseThrow(() -> new ResourceNotFoundException("Vehículo no encontrado con ID: " + vehicleId));

        List<Delivery> deliveries = deliveryRepository.findByVehicleId(vehicleId);
        List<FuelRecord> fuelRecords = fuelRecordRepository.findByVehicleId(vehicleId);
        List<MaintenanceRecord> maintenanceRecords = maintenanceRecordRepository.findByVehicleId(vehicleId);

        VehicleOperationsHistory.Summary summary = computeSummary(deliveries, fuelRecords, maintenanceRecords);

        return new VehicleOperationsHistory(vehicleId, vehicle.getPlate(), deliveries, fuelRecords, maintenanceRecords, summary);
    }

    /**
     * Aggregates the raw records into the business totals exposed to the client.
     */
    private VehicleOperationsHistory.Summary computeSummary(
            List<Delivery> deliveries,
            List<FuelRecord> fuelRecords,
            List<MaintenanceRecord> maintenanceRecords) {

        long deliveredCount = deliveries.stream()
                .filter(d -> DELIVERED_STATES.contains(d.getStatus()))
                .count();

        double totalFuelCost = fuelRecords.stream()
                .filter(r -> "APPROVED".equalsIgnoreCase(r.getStatus()))
                .mapToDouble(r -> r.getCost() == null ? 0.0 : r.getCost())
                .sum();
        double totalFuelLiters = fuelRecords.stream()
                .filter(r -> "APPROVED".equalsIgnoreCase(r.getStatus()))
                .mapToDouble(r -> r.getLiters() == null ? 0.0 : r.getLiters())
                .sum();

        double totalMaintenanceCost = maintenanceRecords.stream()
                .mapToDouble(r -> r.getCost() == null ? 0.0 : r.getCost())
                .sum();

        return new VehicleOperationsHistory.Summary(
                deliveries.size(),
                deliveredCount,
                fuelRecords.size(),
                totalFuelCost,
                totalFuelLiters,
                maintenanceRecords.size(),
                totalMaintenanceCost
        );
    }
}