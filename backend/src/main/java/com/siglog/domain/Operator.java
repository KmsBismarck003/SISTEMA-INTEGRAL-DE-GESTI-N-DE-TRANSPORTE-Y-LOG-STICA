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
@Document(collection = "operators")
public class Operator {

    @Id
    private String id;

    private String userId; // Reference to users (nullable)

    @Indexed
    private String name;

    @Indexed(unique = true)
    private String documentId;

    @Indexed(unique = true)
    private String licenseNumber;

    private String licenseType;

    private Instant licenseIssue;

    private Instant licenseExpiry;

    private String phone;

    private String email;

    private String branch;

    private OperatorStatus status;

    private boolean active;

    private Instant createdAt;
}
