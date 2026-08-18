package com.siglog.repositories;

import com.siglog.domain.Operator;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface OperatorRepository extends MongoRepository<Operator, String> {
    Optional<Operator> findByDocumentId(String documentId);
    Optional<Operator> findByLicenseNumber(String licenseNumber);
    Optional<Operator> findByUserId(String userId);
    Optional<Operator> findByEmail(String email);
    boolean existsByDocumentId(String documentId);
    boolean existsByLicenseNumber(String licenseNumber);
}
