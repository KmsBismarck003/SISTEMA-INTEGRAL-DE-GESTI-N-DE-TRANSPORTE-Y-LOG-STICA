package com.siglog.services;

import com.siglog.domain.*;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.repositories.DeliveryRepository;
import com.siglog.repositories.OperatorRepository;
import com.siglog.repositories.VehicleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j
public class DeliveryService {

    private final DeliveryRepository deliveryRepository;
    private final VehicleRepository vehicleRepository;
    private final OperatorRepository operatorRepository;
    private final com.siglog.repositories.ClientRepository clientRepository;
    private final com.siglog.repositories.RouteRepository routeRepository;

    private static final Map<DeliveryStatus, Set<DeliveryStatus>> ALLOWED_TRANSITIONS = Map.of(
            DeliveryStatus.PENDING, Set.of(DeliveryStatus.EN_RUTA, DeliveryStatus.CANCELADO),
            DeliveryStatus.EN_RUTA, Set.of(DeliveryStatus.EN_RUTA, DeliveryStatus.ENTREGADO, DeliveryStatus.REBOTADO, DeliveryStatus.CANCELADO),
            DeliveryStatus.ENTREGADO, Set.of(DeliveryStatus.RETORNANDO),
            DeliveryStatus.RETORNANDO, Set.of(DeliveryStatus.COMPLETADO),
            DeliveryStatus.COMPLETADO, Set.of(),
            DeliveryStatus.CANCELADO, Set.of(),
            DeliveryStatus.REBOTADO, Set.of()
    );

    public List<Delivery> getAllDeliveries() {
        log.info("Obteniendo todos los despachos");
        return deliveryRepository.findAll().stream().peek(this::enrichTripStatus).toList();
    }

    public List<Delivery> getAllDeliveriesByBranch(String branch) {
        log.info("Obteniendo despachos para la sucursal: {}", branch);
        Set<String> vehicleIds = vehicleRepository.findAll().stream()
                .filter(v -> branch.equalsIgnoreCase(v.getBranch()))
                .map(Vehicle::getId)
                .collect(java.util.stream.Collectors.toSet());
        Set<String> operatorIds = operatorRepository.findAll().stream()
                .filter(o -> branch.equalsIgnoreCase(o.getBranch()))
                .map(Operator::getId)
                .collect(java.util.stream.Collectors.toSet());

        return deliveryRepository.findAll().stream()
                .filter(d -> vehicleIds.contains(d.getVehicleId()) || operatorIds.contains(d.getOperatorId()))
                .peek(this::enrichTripStatus)
                .toList();
    }

    public List<Delivery> getDeliveriesByOperator(String operatorId) {
        log.info("Obteniendo despachos asignados al operador ID: {}", operatorId);
        return deliveryRepository.findByOperatorId(operatorId).stream().peek(this::enrichTripStatus).toList();
    }

    public Optional<Delivery> getDeliveryById(String id) {
        log.info("Buscando despacho por ID: {}", id);
        return deliveryRepository.findById(id).map(d -> {
            enrichTripStatus(d);
            return d;
        });
    }

    /**
     * Computes derived operational flags (overdue / returnOverdue) based on persisted
     * timestamps and the route's estimated duration. It is purely informational: it never
     * changes the delivery state. For in-transit trips the reference time is the departure
     * timestamp (or the last update for legacy records); for returns it is the last update.
     */
    private void enrichTripStatus(Delivery delivery) {
        Instant reference = delivery.getDepartedAt() != null ? delivery.getDepartedAt() : delivery.getUpdatedAt();
        Integer estimated = delivery.getEstimatedDurationMin();
        boolean hasTimeline = reference != null && estimated != null && estimated > 0;

        if (delivery.getStatus() == DeliveryStatus.EN_RUTA) {
            delivery.setOverdue(hasTimeline && Instant.now().isAfter(reference.plusSeconds(estimated * 60L)));
        } else {
            delivery.setOverdue(false);
        }

        if (delivery.getStatus() == DeliveryStatus.RETORNANDO) {
            delivery.setReturnOverdue(hasTimeline && Instant.now().isAfter(reference.plusSeconds(estimated * 60L)));
        } else {
            delivery.setReturnOverdue(false);
        }
    }

    @Transactional
    public Delivery createDelivery(Delivery delivery, String supervisorBranch) {
        log.info("Creando nuevo despacho");
        delivery.setStatus(DeliveryStatus.PENDING);
        delivery.setCreatedAt(Instant.now());
        delivery.setUpdatedAt(Instant.now());

        // Verify the referenced client exists and is active (referential integrity)
        com.siglog.domain.Client client = clientRepository.findById(delivery.getClientId())
                .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado con ID: " + delivery.getClientId()));
        if (!client.isActive()) {
            throw new IllegalArgumentException("El cliente " + client.getName() + " está desactivado y no puede recibir despachos");
        }

        // Verify the referenced route exists and is active (referential integrity)
        com.siglog.domain.Route route = routeRepository.findById(delivery.getRouteId())
                .orElseThrow(() -> new ResourceNotFoundException("Ruta no encontrada con ID: " + delivery.getRouteId()));
        if (!route.isActive()) {
            throw new IllegalArgumentException("La ruta " + route.getName() + " está desactivada y no puede usarse para despachos");
        }
        
        // Verify vehicle exists and is available for assignment
        Vehicle vehicle = vehicleRepository.findById(delivery.getVehicleId())
                .orElseThrow(() -> new ResourceNotFoundException("Vehículo no encontrado con ID: " + delivery.getVehicleId()));
        if (vehicle.getStatus() != VehicleStatus.AVAILABLE || !vehicle.isActive()) {
            log.warn("Asignación rechazada: el vehículo placas {} no está disponible (Estado: {}, Activo: {})", vehicle.getPlate(), vehicle.getStatus(), vehicle.isActive());
            throw new IllegalArgumentException("El vehículo " + vehicle.getPlate() + " no está disponible para asignación (Estado: " + vehicle.getStatus() + ")");
        }

        // Verify branch matches for supervisor
        if (supervisorBranch != null && !supervisorBranch.trim().isEmpty()) {
            if (!supervisorBranch.equalsIgnoreCase(vehicle.getBranch())) {
                throw new IllegalArgumentException("El vehículo " + vehicle.getPlate() + " pertenece a la sucursal " + vehicle.getBranch() + " y no puede ser asignado por un supervisor de " + supervisorBranch);
            }
        }

        // Verify operator exists and is available for assignment
        Operator operator = operatorRepository.findById(delivery.getOperatorId())
                .orElseThrow(() -> new ResourceNotFoundException("Operador no encontrado con ID: " + delivery.getOperatorId()));
        if (operator.getStatus() != OperatorStatus.AVAILABLE || !operator.isActive()) {
            log.warn("Asignación rechazada: el operador {} no está disponible (Estado: {}, Activo: {})", operator.getName(), operator.getStatus(), operator.isActive());
            throw new IllegalArgumentException("El operador " + operator.getName() + " no está disponible para asignación (Estado: " + operator.getStatus() + ")");
        }
        if (operator.getLicenseExpiry() != null && operator.getLicenseExpiry().isBefore(Instant.now())) {
            log.warn("Asignación rechazada: el operador {} tiene la licencia vencida (Vencimiento: {})", operator.getName(), operator.getLicenseExpiry());
            throw new IllegalArgumentException("El operador " + operator.getName() + " no puede ser asignado porque su licencia está vencida (Vencimiento: " + operator.getLicenseExpiry() + ").");
        }

        // Verify branch matches for supervisor
        if (supervisorBranch != null && !supervisorBranch.trim().isEmpty()) {
            if (!supervisorBranch.equalsIgnoreCase(operator.getBranch())) {
                throw new IllegalArgumentException("El operador " + operator.getName() + " pertenece a la sucursal " + operator.getBranch() + " y no puede ser asignado por un supervisor de " + supervisorBranch);
            }
        }

        return deliveryRepository.save(delivery);
    }

    @Transactional
    public Delivery updateDelivery(String id, Delivery deliveryDetails, String supervisorBranch) {
        log.info("Actualizando datos del despacho ID: {}", id);
        Delivery delivery = deliveryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Despacho no encontrado con ID: " + id));

        // Terminal states are historical records; they must not be rewritten
        if (delivery.getStatus() == DeliveryStatus.COMPLETADO
                || delivery.getStatus() == DeliveryStatus.CANCELADO
                || delivery.getStatus() == DeliveryStatus.REBOTADO) {
            throw new IllegalStateException("El despacho " + delivery.getDeliveryCode() + " está en estado "
                    + delivery.getStatus() + " (registro histórico). No puede modificarse.");
        }

        // Referential integrity on the client when it changes
        if (deliveryDetails.getClientId() != null && !deliveryDetails.getClientId().equals(delivery.getClientId())) {
            com.siglog.domain.Client newClient = clientRepository.findById(deliveryDetails.getClientId())
                    .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado con ID: " + deliveryDetails.getClientId()));
            if (!newClient.isActive()) {
                throw new IllegalArgumentException("El cliente " + newClient.getName() + " está desactivado y no puede recibir despachos");
            }
        }

        // Referential integrity on the route when it changes
        if (deliveryDetails.getRouteId() != null && !deliveryDetails.getRouteId().equals(delivery.getRouteId())) {
            com.siglog.domain.Route newRoute = routeRepository.findById(deliveryDetails.getRouteId())
                    .orElseThrow(() -> new ResourceNotFoundException("Ruta no encontrada con ID: " + deliveryDetails.getRouteId()));
            if (!newRoute.isActive()) {
                throw new IllegalArgumentException("La ruta " + newRoute.getName() + " está desactivada y no puede usarse para despachos");
            }
        }

        if (deliveryDetails.getVehicleId() != null && !deliveryDetails.getVehicleId().equals(delivery.getVehicleId())) {
            Vehicle newVehicle = vehicleRepository.findById(deliveryDetails.getVehicleId())
                    .orElseThrow(() -> new ResourceNotFoundException("Vehículo no encontrado con ID: " + deliveryDetails.getVehicleId()));
            if (newVehicle.getStatus() != VehicleStatus.AVAILABLE || !newVehicle.isActive()) {
                throw new IllegalArgumentException("El vehículo " + newVehicle.getPlate() + " no está disponible para asignación (Estado: " + newVehicle.getStatus() + ")");
            }
            if (supervisorBranch != null && !supervisorBranch.trim().isEmpty()) {
                if (!supervisorBranch.equalsIgnoreCase(newVehicle.getBranch())) {
                    throw new IllegalArgumentException("El vehículo " + newVehicle.getPlate() + " pertenece a la sucursal " + newVehicle.getBranch() + " y no puede ser asignado por un supervisor de " + supervisorBranch);
                }
            }
        }

        if (deliveryDetails.getOperatorId() != null && !deliveryDetails.getOperatorId().equals(delivery.getOperatorId())) {
            Operator newOperator = operatorRepository.findById(deliveryDetails.getOperatorId())
                    .orElseThrow(() -> new ResourceNotFoundException("Operador no encontrado con ID: " + deliveryDetails.getOperatorId()));
            if (newOperator.getStatus() != OperatorStatus.AVAILABLE || !newOperator.isActive()) {
                throw new IllegalArgumentException("El operador " + newOperator.getName() + " no está disponible para asignación (Estado: " + newOperator.getStatus() + ")");
            }
            if (newOperator.getLicenseExpiry() != null && newOperator.getLicenseExpiry().isBefore(Instant.now())) {
                throw new IllegalArgumentException("El operador " + newOperator.getName() + " no puede ser asignado porque su licencia está vencida (Vencimiento: " + newOperator.getLicenseExpiry() + ").");
            }
            if (supervisorBranch != null && !supervisorBranch.trim().isEmpty()) {
                if (!supervisorBranch.equalsIgnoreCase(newOperator.getBranch())) {
                    throw new IllegalArgumentException("El operador " + newOperator.getName() + " pertenece a la sucursal " + newOperator.getBranch() + " y no puede ser asignado por un supervisor de " + supervisorBranch);
                }
            }
        }

        delivery.setClientId(deliveryDetails.getClientId());
        delivery.setRouteId(deliveryDetails.getRouteId());
        delivery.setVehicleId(deliveryDetails.getVehicleId());
        delivery.setOperatorId(deliveryDetails.getOperatorId());
        delivery.setDate(deliveryDetails.getDate());
        delivery.setScheduledTime(deliveryDetails.getScheduledTime());
        delivery.setEstimatedDurationMin(deliveryDetails.getEstimatedDurationMin());
        delivery.setDelayMin(deliveryDetails.getDelayMin());
        delivery.setDelayReason(deliveryDetails.getDelayReason());
        delivery.setCargoType(deliveryDetails.getCargoType());
        delivery.setCargoDescription(deliveryDetails.getCargoDescription());
        delivery.setCargoWeightKg(deliveryDetails.getCargoWeightKg());
        delivery.setCargoQuantity(deliveryDetails.getCargoQuantity());
        delivery.setUpdatedAt(Instant.now());

        return deliveryRepository.save(delivery);
    }

    @Transactional
    public Delivery updateDeliveryStatus(String id, DeliveryStatus status, String incidentDescription) {
        log.info("Actualizando estado del despacho ID: {} a {}", id, status);
        Delivery delivery = deliveryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Despacho no encontrado con ID: " + id));

        DeliveryStatus oldStatus = delivery.getStatus();
        Set<DeliveryStatus> allowed = ALLOWED_TRANSITIONS.getOrDefault(oldStatus, Set.of());
        if (!allowed.contains(status)) {
            log.warn("Transición rechazada: {} -> {} para el despacho ID: {}", oldStatus, status, id);
            throw new IllegalStateException("Transición no permitida de " + oldStatus + " a " + status);
        }

        delivery.setStatus(status);
        delivery.setUpdatedAt(Instant.now());

        // Record real departure timestamp when the trip starts
        if (status == DeliveryStatus.EN_RUTA) {
            recordDeparture(delivery);
        }

        // Compute real duration when the delivery is completed
        if (status == DeliveryStatus.ENTREGADO) {
            applyArrivalMetrics(delivery);
        }

        // Fallback: compute metrics at closing time if they were never set
        if (status == DeliveryStatus.COMPLETADO && delivery.getActualDurationMin() == null) {
            applyArrivalMetrics(delivery);
        }

        // Handle vehicle & operator status based on state transitions.
        // IN_ROUTE is the semantic state for a vehicle currently on a delivery;
        // ACTIVE is kept for the delivered/returning legs to preserve the existing
        // workflow (vehicle stays busy until the trip is closed).
        if (status == DeliveryStatus.EN_RUTA) {
            updateVehicleStatusHelper(delivery.getVehicleId(), VehicleStatus.IN_ROUTE);
            updateOperatorStatusHelper(delivery.getOperatorId(), OperatorStatus.ACTIVE);
        } else if (status == DeliveryStatus.ENTREGADO || status == DeliveryStatus.RETORNANDO) {
            updateVehicleStatusHelper(delivery.getVehicleId(), VehicleStatus.ACTIVE);
            updateOperatorStatusHelper(delivery.getOperatorId(), OperatorStatus.ACTIVE);
        } else if (status == DeliveryStatus.COMPLETADO || status == DeliveryStatus.CANCELADO || status == DeliveryStatus.REBOTADO) {
            updateVehicleStatusHelper(delivery.getVehicleId(), VehicleStatus.AVAILABLE);
            updateOperatorStatusHelper(delivery.getOperatorId(), OperatorStatus.AVAILABLE);
        }

        // Handle incident registration if description is provided
        if (incidentDescription != null && !incidentDescription.trim().isEmpty()) {
            if (delivery.getIncidents() == null) {
                delivery.setIncidents(new ArrayList<>());
            }
            Incident incident = Incident.builder()
                    .description(incidentDescription)
                    .time(Instant.now())
                    .type("RETRASO")
                    .build();
            delivery.getIncidents().add(incident);
            delivery.setDelayReason("RETRASO");
            syncDelayMinutes(delivery);
            
            log.warn("Incidente registrado en despacho ID {}: {}", id, incidentDescription);
        }

        return deliveryRepository.save(delivery);
    }

    @Transactional
    public Delivery confirmDelivery(String id, Boolean arrivedOk, String evidence, String notes) {
        log.info("Confirmando entrega para el despacho ID: {}", id);
        Delivery delivery = deliveryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Despacho no encontrado con ID: " + id));

        if (delivery.getStatus() != DeliveryStatus.EN_RUTA) {
            throw new IllegalStateException("Solo se puede confirmar la entrega de un despacho en estado EN_RUTA");
        }

        if (evidence == null || evidence.trim().isEmpty()) {
            throw new IllegalArgumentException("La evidencia de entrega es obligatoria para confirmar el despacho");
        }

        delivery.setStatus(DeliveryStatus.ENTREGADO);
        delivery.setArrivedOk(arrivedOk);
        delivery.setDeliveryEvidence(evidence);
        delivery.setDeliveryNotes(notes);
        delivery.setUpdatedAt(Instant.now());

        // Compute real duration against the persisted departure timestamp
        applyArrivalMetrics(delivery);

        // Keep vehicle and driver busy (ACTIVE) until they return or get another mission
        updateVehicleStatusHelper(delivery.getVehicleId(), VehicleStatus.ACTIVE);
        updateOperatorStatusHelper(delivery.getOperatorId(), OperatorStatus.ACTIVE);

        return deliveryRepository.save(delivery);
    }

    @Transactional
    public Delivery reportIncident(String id, Incident incident) {
        log.info("Registrando incidente para el despacho ID: {}", id);
        Delivery delivery = deliveryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Despacho no encontrado con ID: " + id));

        if (delivery.getIncidents() == null) {
            delivery.setIncidents(new ArrayList<>());
        }

        if (incident.getTime() == null) {
            incident.setTime(Instant.now());
        }

        delivery.getIncidents().add(incident);
        delivery.setDelayReason(mapIncidentTypeToDelayReason(incident.getType()));
        syncDelayMinutes(delivery);

        // If there is vehicle damage, put vehicle into MAINTENANCE
        if (Boolean.TRUE.equals(incident.getVehicleDamage())) {
            log.warn("Se reportaron daños al vehículo ID: {}. Cambiando estado a MANTENIMIENTO.", delivery.getVehicleId());
            updateVehicleStatusHelper(delivery.getVehicleId(), VehicleStatus.MAINTENANCE);
        }

        delivery.setUpdatedAt(Instant.now());
        return deliveryRepository.save(delivery);
    }

    /**
     * Keeps delayReason/delayMin consistent with the reported incident: incidents are the
     * operational source of truth, so the delivery must never keep "NINGUNA" while an
     * incident (a delay cause) is recorded.
     */
    private String mapIncidentTypeToDelayReason(String type) {
        if (type == null || type.trim().isEmpty()) {
            return "OTRO";
        }
        String normalized = type.trim().toLowerCase()
                .replace('á', 'a').replace('é', 'e').replace('í', 'i')
                .replace('ó', 'o').replace('ú', 'u').replace('ñ', 'n');
        if (normalized.contains("transit") || normalized.contains("trafico") || normalized.contains("congestion")) return "TRAFICO";
        if (normalized.contains("accidente")) return "ACCIDENTE";
        if (normalized.contains("mecanica") || normalized.contains("averiado")) return "FALLA_MECANICA";
        if (normalized.contains("direccion")) return "DIRECCION_INCORRECTA";
        if (normalized.contains("cliente ausente") || normalized.contains("cliente no")) return "CLIENTE_NO_DISPONIBLE";
        if (normalized.contains("clima")) return "CLIMA";
        return "OTRO";
    }

    private void syncDelayMinutes(Delivery delivery) {
        if (delivery.getDepartedAt() == null) {
            return;
        }
        long actualMinutes = Math.max(0, Duration.between(delivery.getDepartedAt(), Instant.now()).toMinutes());
        Integer estimated = delivery.getEstimatedDurationMin();
        if (estimated != null && estimated > 0) {
            delivery.setDelayMin(Math.max(0, (int) actualMinutes - estimated));
        }
    }

    private void recordDeparture(Delivery delivery) {
        if (delivery.getDepartedAt() == null) {
            delivery.setDepartedAt(Instant.now());
        }
    }

    private void applyArrivalMetrics(Delivery delivery) {
        if (delivery.getDepartedAt() == null) {
            return;
        }
        Instant now = Instant.now();
        long actualMinutes = Math.max(0, Duration.between(delivery.getDepartedAt(), now).toMinutes());
        delivery.setDeliveredAt(now);
        delivery.setActualDurationMin((int) actualMinutes);
        Integer estimated = delivery.getEstimatedDurationMin();
        if (estimated != null && estimated > 0) {
            delivery.setDelayMin(Math.max(0, (int) actualMinutes - estimated));
        }
    }

    private void updateVehicleStatusHelper(String vehicleId, VehicleStatus status) {
        vehicleRepository.findById(vehicleId).ifPresent(v -> {
            v.setStatus(status);
            vehicleRepository.save(v);
        });
    }

    private void updateOperatorStatusHelper(String operatorId, OperatorStatus status) {
        operatorRepository.findById(operatorId).ifPresent(o -> {
            o.setStatus(status);
            operatorRepository.save(o);
        });
    }
}
