package com.siglog.services;

import com.siglog.domain.User;
import com.siglog.domain.UserRole;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public List<User> getAllUsers() {
        log.info("Obteniendo la lista de todos los usuarios");
        return userRepository.findAll();
    }

    public Optional<User> getUserById(String id) {
        log.info("Buscando usuario con ID: {}", id);
        return userRepository.findById(id);
    }

    public User updateUser(String id, User userDetails) {
        log.info("Actualizando datos del usuario con ID: {}", id);
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado con ID: " + id));

        user.setEmail(userDetails.getEmail());
        user.setRole(userDetails.getRole());
        user.setFullName(userDetails.getFullName());
        user.setPhone(userDetails.getPhone());
        user.setBranch(userDetails.getBranch());
        user.setEmployeeId(userDetails.getEmployeeId());
        
        if (userDetails.getPassword() != null && !userDetails.getPassword().trim().isEmpty()) {
            user.setPassword(passwordEncoder.encode(userDetails.getPassword()));
        }

        user.setUpdatedAt(Instant.now());
        return userRepository.save(user);
    }

    public User toggleUserStatus(String id) {
        log.info("Cambiando estado de actividad para el usuario con ID: {}", id);
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado con ID: " + id));

        user.setActive(!user.isActive());
        user.setUpdatedAt(Instant.now());
        return userRepository.save(user);
    }
}
