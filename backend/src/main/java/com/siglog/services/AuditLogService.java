package com.siglog.services;

import com.siglog.domain.AuditLog;
import com.siglog.repositories.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public void logAction(String userId, String username, String action, String entityName, String entityId, String changeDetails) {
        log.info("Auditoría: Usuario '{}' realizó acción '{}' en '{}' con ID '{}'", username, action, entityName, entityId);
        
        AuditLog auditLog = AuditLog.builder()
                .userId(userId)
                .username(username)
                .action(action)
                .entityName(entityName)
                .entityId(entityId)
                .changeDetails(changeDetails)
                .timestamp(Instant.now())
                .build();

        auditLogRepository.save(auditLog);
    }

    public java.util.List<AuditLog> getAllAuditLogs() {
        log.info("Obteniendo todos los registros de auditoría");
        return auditLogRepository.findAllByOrderByTimestampDesc();
    }

    public java.util.List<AuditLog> getTimeline(String entityName, String entityId) {
        log.info("Obteniendo timeline de auditoría para {} con ID: {}", entityName, entityId);
        return auditLogRepository.findByEntityNameAndEntityIdOrderByTimestampDesc(entityName, entityId);
    }
}
