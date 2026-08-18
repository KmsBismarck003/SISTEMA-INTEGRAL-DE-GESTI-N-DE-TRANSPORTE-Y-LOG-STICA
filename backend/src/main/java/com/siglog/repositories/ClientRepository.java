package com.siglog.repositories;

import com.siglog.domain.Client;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface ClientRepository extends MongoRepository<Client, String> {
    Optional<Client> findByDocumentId(String documentId);
    boolean existsByDocumentId(String documentId);
}
