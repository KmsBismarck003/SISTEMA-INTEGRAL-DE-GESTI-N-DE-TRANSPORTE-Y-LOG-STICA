package com.siglog.controllers;

import com.siglog.domain.User;
import com.siglog.dto.UserResponse;
import com.siglog.security.services.UserDetailsImpl;
import com.siglog.services.AuditLogService;
import com.siglog.services.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*", maxAge = 3600)
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final UserService userService;
    private final AuditLogService auditLogService;

    @GetMapping
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        log.info("ADMIN solicitando lista de usuarios");
        List<UserResponse> response = userService.getAllUsers().stream()
                .map(UserResponse::from)
                .toList();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getUserById(@PathVariable String id) {
        return userService.getUserById(id)
                .map(user -> ResponseEntity.ok(UserResponse.from(user)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable String id,
            @Valid @RequestBody User userDetails,
            Authentication authentication) {

        UserDetailsImpl adminDetails = (UserDetailsImpl) authentication.getPrincipal();
        User updatedUser = userService.updateUser(id, userDetails);

        auditLogService.logAction(
                adminDetails.getId(),
                adminDetails.getUsername(),
                "UPDATE_USER",
                "USER",
                updatedUser.getId(),
                "Updated role or email for user: " + updatedUser.getUsername()
        );

        return ResponseEntity.ok(UserResponse.from(updatedUser));
    }

    @PutMapping("/{id}/toggle")
    public ResponseEntity<UserResponse> toggleUserStatus(@PathVariable String id, Authentication authentication) {
        UserDetailsImpl adminDetails = (UserDetailsImpl) authentication.getPrincipal();
        User toggledUser = userService.toggleUserStatus(id);

        auditLogService.logAction(
                adminDetails.getId(),
                adminDetails.getUsername(),
                "TOGGLE_USER_STATUS",
                "USER",
                toggledUser.getId(),
                "Toggled active state to: " + toggledUser.isActive() + " for user: " + toggledUser.getUsername()
        );

        return ResponseEntity.ok(UserResponse.from(toggledUser));
    }
}