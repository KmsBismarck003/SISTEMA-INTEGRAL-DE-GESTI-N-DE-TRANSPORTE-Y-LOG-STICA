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
@Document(collection = "clients")
public class Client {

    @Id
    private String id;

    @Indexed
    private String name;

    @Indexed(unique = true)
    private String documentId; // NIT / RFC / RUT

    private String contactName;

    private String email;

    private String phone;

    private Address address;

    private boolean active;

    private Instant createdAt;
}
