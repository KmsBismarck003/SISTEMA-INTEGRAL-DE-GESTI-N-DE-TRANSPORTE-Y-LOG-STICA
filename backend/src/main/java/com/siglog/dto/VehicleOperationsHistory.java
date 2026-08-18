package com.siglog.dto;

import com.siglog.domain.Delivery;
import com.siglog.domain.FuelRecord;
import com.siglog.domain.MaintenanceRecord;

import java.util.List;

/**
 * Consolidated operational history of a single fleet vehicle.
 *
 * <p>This is a read-only projection that aggregates deliveries, fuel records and
 * maintenance records so an operator or analyst can inspect the full lifecycle of
 * a vehicle from a single endpoint. The lists are deliberately flat: the frontend
 * can render them without further joins.</p>
 *
 * @param vehicleId    the vehicle identifier this history belongs to
 * @param plate        the vehicle plate (friendly identifier)
 * @param deliveries   all deliveries assigned to the vehicle (any status)
 * @param fuelRecords  all fuel records reported for the vehicle
 * @param maintenanceRecords all maintenance records scheduled/completed for the vehicle
 * @param summary      precomputed business totals for the vehicle (see {@link Summary})
 */
public record VehicleOperationsHistory(
        String vehicleId,
        String plate,
        List<Delivery> deliveries,
        List<FuelRecord> fuelRecords,
        List<MaintenanceRecord> maintenanceRecords,
        Summary summary
) {

    /**
     * Lightweight totals that support quick operational decisions without
     * requiring the client to re-scan every record.
     */
    public record Summary(
            long deliveryCount,
            long deliveredCount,
            long fuelRecordCount,
            double totalFuelCost,
            double totalFuelLiters,
            long maintenanceCount,
            double totalMaintenanceCost
    ) {
    }
}