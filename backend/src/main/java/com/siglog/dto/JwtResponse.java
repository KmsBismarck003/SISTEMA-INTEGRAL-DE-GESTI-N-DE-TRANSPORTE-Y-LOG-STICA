package com.siglog.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class JwtResponse {
    private String token;
    private final String type = "Bearer";
    private String id;
    private String username;
    private String email;
    private String role;
    private String fullName;
    private String phone;
    private String branch;
    private String employeeId;
}
