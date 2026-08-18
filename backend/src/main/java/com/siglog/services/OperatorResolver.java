package com.siglog.services;

import com.siglog.domain.Operator;
import com.siglog.repositories.OperatorRepository;
import com.siglog.security.services.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

/**
 * Resolves the Operator record linked to an authenticated user.
 *
 * The explicit link (Operator.userId) takes precedence; the email is used only as a
 * fallback for records that were linked before the explicit link existed (backwards
 * compatibility). This keeps the resolution consistent across controllers.
 */
@Service
@RequiredArgsConstructor
public class OperatorResolver {

    private final OperatorRepository operatorRepository;

    public boolean isOperatorUser(UserDetailsImpl userDetails) {
        return userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_OPERATOR"));
    }

    public Operator requireCurrentOperator(UserDetailsImpl userDetails) {
        return operatorRepository.findByUserId(userDetails.getId())
                .or(() -> operatorRepository.findByEmail(userDetails.getEmail()))
                .orElseThrow(() -> new AccessDeniedException(
                        "El usuario no está vinculado a un operador. Contacte a un administrador."));
    }
}