package com.siglog.services;

import com.siglog.domain.Operator;
import com.siglog.domain.OperatorStatus;
import com.siglog.domain.User;
import com.siglog.domain.UserRole;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.repositories.OperatorRepository;
import com.siglog.repositories.UserRepository;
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
public class OperatorService {

    private final OperatorRepository operatorRepository;
    private final UserRepository userRepository;

    public List<Operator> getAllActiveOperators() {
        log.info("Obteniendo todos los operadores activos");
        return operatorRepository.findAll().stream()
                .filter(Operator::isActive)
                .collect(Collectors.toList());
    }

    public List<Operator> getAllActiveOperatorsByBranch(String branch) {
        log.info("Obteniendo todos los operadores activos para la sucursal: {}", branch);
        return operatorRepository.findAll().stream()
                .filter(o -> o.isActive() && branch.equalsIgnoreCase(o.getBranch()))
                .collect(Collectors.toList());
    }

    public Optional<Operator> getOperatorById(String id) {
        log.info("Buscando operador con ID: {}", id);
        return operatorRepository.findById(id)
                .filter(Operator::isActive);
    }

    public Operator createOperator(Operator operator) {
        log.info("Registrando nuevo operador con ID de licencia: {}", operator.getLicenseNumber());
        if (operatorRepository.existsByLicenseNumber(operator.getLicenseNumber())) {
            throw new IllegalArgumentException("Ya existe un operador registrado con el número de licencia: " + operator.getLicenseNumber());
        }
        operator.setActive(true);
        operator.setCreatedAt(Instant.now());
        if (operator.getStatus() == null) {
            operator.setStatus(OperatorStatus.AVAILABLE);
        }
        return operatorRepository.save(operator);
    }

    public Operator updateOperator(String id, Operator operatorDetails) {
        log.info("Actualizando datos del operador con ID: {}", id);
        Operator operator = operatorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Operador no encontrado con ID: " + id));

        operator.setName(operatorDetails.getName());
        operator.setPhone(operatorDetails.getPhone());
        operator.setLicenseNumber(operatorDetails.getLicenseNumber());
        operator.setLicenseType(operatorDetails.getLicenseType());
        operator.setLicenseIssue(operatorDetails.getLicenseIssue());
        operator.setLicenseExpiry(operatorDetails.getLicenseExpiry());
        operator.setBranch(operatorDetails.getBranch());
        
        return operatorRepository.save(operator);
    }

    public Operator updateOperatorStatus(String id, OperatorStatus status) {
        log.info("Actualizando estado de operación del operador ID: {} a {}", id, status);
        Operator operator = operatorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Operador no encontrado con ID: " + id));
        operator.setStatus(status);
        return operatorRepository.save(operator);
    }

    public void deleteOperatorLogically(String id) {
        log.info("Eliminando de forma lógica operador con ID: {}", id);
        Operator operator = operatorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Operador no encontrado con ID: " + id));
        operator.setActive(false);
        operator.setStatus(OperatorStatus.SUSPENDED);
        operatorRepository.save(operator);
    }

    public Operator linkUser(String id, String userId) {
        log.info("Vinculando usuario ID: {} al operador con ID: {}", userId, id);
        Operator operator = operatorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Operador no encontrado con ID: " + id));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado con ID: " + userId));

        if (user.getRole() != UserRole.OPERATOR) {
            throw new IllegalArgumentException("Solo los usuarios con rol OPERATOR pueden vincularse a un operador");
        }
        if (!user.isActive()) {
            throw new IllegalArgumentException("El usuario está inactivo y no puede vincularse a un operador");
        }

        operatorRepository.findByUserId(userId).ifPresent(other -> {
            if (!other.getId().equals(operator.getId())) {
                throw new IllegalArgumentException("El usuario ya está vinculado al operador: " + other.getName());
            }
        });

        operator.setUserId(userId);
        return operatorRepository.save(operator);
    }

    public Operator unlinkUser(String id) {
        log.info("Desvinculando usuario del operador con ID: {}", id);
        Operator operator = operatorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Operador no encontrado con ID: " + id));
        operator.setUserId(null);
        return operatorRepository.save(operator);
    }
}
