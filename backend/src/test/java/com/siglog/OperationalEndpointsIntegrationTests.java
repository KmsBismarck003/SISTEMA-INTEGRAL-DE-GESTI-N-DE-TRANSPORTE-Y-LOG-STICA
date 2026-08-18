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
 * Integration tests for the operational endpoints added to close the audit gaps:
 * consolidated vehicle history and overdue maintenance.
 *
 * Tests exercise the real controller -> service -> MongoDB path (fresh Spring
 * context, independent of any already-running production process).
 */
@SpringBootTest
@AutoConfigureMockMvc
class OperationalEndpointsIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private static final String ADMIN_USER = "admin";
    private static final String ADMIN_PASS = "gearsof2";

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
    void vehicleOperationsReturnsConsolidatedHistory() throws Exception {
        String token = login(ADMIN_USER, ADMIN_PASS);

        MvcResult vehiclesResult = mockMvc.perform(get("/api/vehicles")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode vehicles = objectMapper.readTree(vehiclesResult.getResponse().getContentAsString());
        assertThat(vehicles.isArray() && vehicles.size() > 0)
                .as("seeded fleet must contain at least one vehicle")
                .isTrue();
        String vehicleId = vehicles.get(0).get("id").asText();

        MvcResult result = mockMvc.perform(get("/api/vehicles/{id}/operations", vehicleId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());

        assertThat(json.get("vehicleId").asText()).isEqualTo(vehicleId);
        assertThat(json.get("plate").asText()).isNotBlank();
        assertThat(json.get("deliveries").isArray()).isTrue();
        assertThat(json.get("fuelRecords").isArray()).isTrue();
        assertThat(json.get("maintenanceRecords").isArray()).isTrue();

        JsonNode summary = json.get("summary");
        assertThat(summary.get("deliveryCount").asLong()).isGreaterThanOrEqualTo(0);
        assertThat(summary.get("fuelRecordCount").asLong()).isGreaterThanOrEqualTo(0);
        assertThat(summary.get("maintenanceCount").asLong()).isGreaterThanOrEqualTo(0);
        assertThat(summary.has("totalFuelCost")).isTrue();
        assertThat(summary.has("totalMaintenanceCost")).isTrue();
    }

    @Test
    void vehicleOperationsForUnknownVehicleReturnsNotFound() throws Exception {
        String token = login(ADMIN_USER, ADMIN_PASS);
        mockMvc.perform(get("/api/vehicles/000000000000000000000000/operations")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());
    }

    @Test
    void overdueMaintenanceReturnsList() throws Exception {
        String token = login(ADMIN_USER, ADMIN_PASS);
        mockMvc.perform(get("/api/maintenance/overdue")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    void overdueMaintenanceIsRejectedForOperator() throws Exception {
        String operatorBody = objectMapper.writeValueAsString(
                java.util.Map.of("username", "op_planta_toluca_1", "password", "gearsof2"));
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(operatorBody))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String token = json.get("token").asText();

        mockMvc.perform(get("/api/maintenance/overdue")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }
}