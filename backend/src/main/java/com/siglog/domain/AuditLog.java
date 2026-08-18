package com.siglog.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Document(collection = "audit_logs")
public class AuditLog {

    @Id
    private String id;

    private String userId;

    private String username;

    private String action; // CREATE, UPDATE, DELETE

    private String entityName; // e.g. VEHICLE, OPERATOR, CLIENT, DELIVERY

    private String entityId;

    private String changeDetails;

    @Indexed
    private Instant timestamp;
}
