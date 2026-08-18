package com.siglog.controllers;

import com.siglog.domain.User;
import com.siglog.domain.UserRole;
import com.siglog.dto.JwtResponse;
import com.siglog.dto.LoginRequest;
import com.siglog.dto.MessageResponse;
import com.siglog.dto.RegisterRequest;
import com.siglog.repositories.UserRepository;
import com.siglog.security.jwt.JwtUtils;
import com.siglog.security.services.UserDetailsImpl;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder encoder;
    private final JwtUtils jwtUtils;

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@Valid @RequestBody LoginRequest loginRequest) {
        log.info("Intento de inicio de sesión para el usuario: {}", loginRequest.getUsername());
        
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(loginRequest.getUsername(), loginRequest.getPassword())
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = jwtUtils.generateJwtToken(authentication);

        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        String role = userDetails.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .findFirst()
                .orElse("ROLE_OPERATOR")
                .replace("ROLE_", "");

        log.info("Usuario {} autenticado con éxito. Rol: {}", loginRequest.getUsername(), role);

        return ResponseEntity.ok(JwtResponse.builder()
                .token(jwt)
                .id(userDetails.getId())
                .username(userDetails.getUsername())
                .email(userDetails.getEmail())
                .role(role)
                .fullName(userDetails.getFullName())
                .phone(userDetails.getPhone())
                .branch(userDetails.getBranch())
                .employeeId(userDetails.getEmployeeId())
                .build());
    }

    @PostMapping("/register")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> registerUser(@Valid @RequestBody RegisterRequest signUpRequest) {
        log.info("Solicitud de registro de nuevo usuario: {} por parte de un Administrador", signUpRequest.getUsername());

        if (userRepository.existsByUsername(signUpRequest.getUsername())) {
            return ResponseEntity
                    .badRequest()
                    .body(new MessageResponse("Error: ¡El nombre de usuario ya está registrado!"));
        }

        if (userRepository.existsByEmail(signUpRequest.getEmail())) {
            return ResponseEntity
                    .badRequest()
                    .body(new MessageResponse("Error: ¡El correo electrónico ya está registrado!"));
        }

        // Determine user role
        UserRole userRole = UserRole.OPERATOR;
        String requestedRole = signUpRequest.getRole();
        if (requestedRole != null) {
            try {
                userRole = UserRole.valueOf(requestedRole.toUpperCase());
            } catch (IllegalArgumentException e) {
                return ResponseEntity
                        .badRequest()
                        .body(new MessageResponse("Error: Rol no válido. Roles válidos: ADMIN, SUPERVISOR, OPERATOR, ANALYST"));
            }
        }

        // Create new user's account
        User user = User.builder()
                .username(signUpRequest.getUsername())
                .email(signUpRequest.getEmail())
                .password(encoder.encode(signUpRequest.getPassword()))
                .role(userRole)
                .active(signUpRequest.isActive())
                .fullName(signUpRequest.getFullName())
                .phone(signUpRequest.getPhone())
                .branch(signUpRequest.getBranch())
                .employeeId(signUpRequest.getEmployeeId())
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        userRepository.save(user);
        log.info("Usuario {} registrado exitosamente con el rol: {}", user.getUsername(), user.getRole());

        return ResponseEntity.ok(new MessageResponse("¡Usuario registrado exitosamente!"));
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("No autenticado"));
        }

        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        String role = userDetails.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .findFirst()
                .orElse("ROLE_OPERATOR")
                .replace("ROLE_", "");

        return ResponseEntity.ok(JwtResponse.builder()
                .id(userDetails.getId())
                .username(userDetails.getUsername())
                .email(userDetails.getEmail())
                .role(role)
                .fullName(userDetails.getFullName())
                .phone(userDetails.getPhone())
                .branch(userDetails.getBranch())
                .employeeId(userDetails.getEmployeeId())
                .build());
    }
}
