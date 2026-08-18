package com.siglog.domain;

/**
 * Operational states of a fleet vehicle.
 *
 * <p>These values are stored as strings in MongoDB, so adding new states is
 * backward-compatible with existing documents. {@code ACTIVE} is kept for legacy
 * records created before {@code IN_ROUTE} existed; the application should prefer
 * {@link #IN_ROUTE} for new assignments.</p>
 */
public enum VehicleStatus {
    /** Vehicle is idle and can be assigned to a new delivery. */
    AVAILABLE,
    /** Vehicle is currently moving on an assigned delivery. */
    IN_ROUTE,
    /** Vehicle is in the workshop or scheduled for maintenance. */
    MAINTENANCE,
    /** Vehicle is out of service (temporarily or permanently). */
    OUT_OF_SERVICE,
    /** Legacy busy state (kept for records created before {@link #IN_ROUTE}). */
    ACTIVE,
    /** Legacy deactivated state (logical delete). */
    INACTIVE
}
