package com.siglog.dto;

import com.siglog.domain.User;
import com.siglog.domain.UserRole;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class UserResponse {

    private String id;
    private String username;
    private String email;
    private UserRole role;
    private boolean active;
    private String fullName;
    private String phone;
    private String branch;
    private String employeeId;
    private Instant createdAt;
    private Instant updatedAt;

    public static UserResponse from(User user) {
        if (user == null) {
            return null;
        }
        return UserResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .role(user.getRole())
                .active(user.isActive())
                .fullName(user.getFullName())
                .phone(user.getPhone())
                .branch(user.getBranch())
                .employeeId(user.getEmployeeId())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }
}