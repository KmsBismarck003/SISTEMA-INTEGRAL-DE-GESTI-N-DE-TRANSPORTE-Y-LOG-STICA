package com.siglog;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Integration tests over the live SIG-LOG API.
 *
 * These tests exercise real HTTP endpoints (controller -> service -> MongoDB),
 * covering the security corrections made during the audit:
 *   1. Passwords must never be serialized by /api/users.
 *   2. RBAC: OPERATOR must be rejected from admin-only endpoints.
 *   3. Admin login works and returns a usable token.
 */
@SpringBootTest
@AutoConfigureMockMvc
class SecurityIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    private final ObjectMapper objectMapper = new ObjectMapper();

    // Credentials of the seeded demo accounts (DatabaseSeeder) against the live
    // MongoDB. Admin/Analyst exist as users; the operator demo account is
    // op_planta_toluca_1 (there is no plain "operator" user in the seed).
    private static final String ADMIN_USER = "admin";
    private static final String ADMIN_PASS = "gearsof2";
    private static final String ANALYST_USER = "analyst";
    private static final String ANALYST_PASS = "gearsof2";
    private static final String OPERATOR_USER = "op_planta_toluca_1";
    private static final String OPERATOR_PASS = "gearsof2";

    private String login(String username, String password) throws Exception {
        String body = objectMapper.writeValueAsString(
                java.util.Map.of("username", username, "password", password));
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    void adminLoginReturnsToken() throws Exception {
        String token = login(ADMIN_USER, ADMIN_PASS);
        assertThat(token).isNotBlank();
        assertThat(token.split("\\.")).hasSize(3);
    }

    @Test
    void usersEndpointNeverExposesPassword() throws Exception {
        String token = login(ADMIN_USER, ADMIN_PASS);
        MvcResult result = mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        assertThat(json.isArray()).isTrue();
        assertThat(json.size()).isGreaterThan(0);
        for (JsonNode user : json) {
            assertThat(user.has("password")).as("password must not be serialized for %s", user.get("username").asText())
                    .isFalse();
            assertThat(user.has("username")).isTrue();
        }
    }

    @Test
    void operatorIsForbiddenFromAdminEndpoints() throws Exception {
        String token = login(OPERATOR_USER, OPERATOR_PASS);
        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/audit-logs")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void analystCanReadDeliveriesButNotUsers() throws Exception {
        String token = login(ANALYST_USER, ANALYST_PASS);
        mockMvc.perform(get("/api/deliveries")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void unauthenticatedRequestIsRejected() throws Exception {
        mockMvc.perform(get("/api/deliveries"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/users"))
                .andExpect(status().isUnauthorized());
    }
}