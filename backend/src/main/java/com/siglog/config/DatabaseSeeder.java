package com.siglog.config;

import com.siglog.domain.*;
import com.siglog.repositories.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Component
@Slf4j
@RequiredArgsConstructor
public class DatabaseSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final ClientRepository clientRepository;
    private final VehicleRepository vehicleRepository;
    private final OperatorRepository operatorRepository;
    private final RouteRepository routeRepository;
    private final DeliveryRepository deliveryRepository;
    private final FuelRecordRepository fuelRecordRepository;
    private final MaintenanceRecordRepository maintenanceRecordRepository;
    private final AuditLogRepository auditLogRepository;
    private final PlantRepository plantRepository;

    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Override
    public void run(String... args) throws Exception {
        if (userRepository.count() > 0) {
            log.info("Database already seeded. Skipping initial CommandLineRunner seeder.");
            return;
        }
        log.info("Cleaning up and initializing seed data...");
        seedData();
        log.info("Database seeding completed successfully.");
    }

    private void seedData() {
        // Clear existing data to prevent duplicate/inconsistent records
        userRepository.deleteAll();
        clientRepository.deleteAll();
        vehicleRepository.deleteAll();
        operatorRepository.deleteAll();
        routeRepository.deleteAll();
        deliveryRepository.deleteAll();
        fuelRecordRepository.deleteAll();
        maintenanceRecordRepository.deleteAll();
        auditLogRepository.deleteAll();
        plantRepository.deleteAll();

        Instant now = Instant.now();
        BCryptPasswordEncoder encoder = passwordEncoder;

        // 1. Seed Admin
        User admin = User.builder()
                .username("admin")
                .password(encoder.encode("gearsof2"))
                .email("admin@siglog.com")
                .role(UserRole.ADMIN)
                .fullName("Administrador General")
                .active(true)
                .createdAt(now)
                .updatedAt(now)
                .build();
        userRepository.save(admin);

        // 2. Seed Analyst
        User analyst = User.builder()
                .username("analyst")
                .password(encoder.encode("gearsof2"))
                .email("analyst@siglog.com")
                .role(UserRole.ANALYST)
                .fullName("Analista de Datos")
                .active(true)
                .createdAt(now)
                .updatedAt(now)
                .build();
        userRepository.save(analyst);

        // 3. Define 20 Plants
        String[] plantNames = {
            "Planta Toluca", "Planta Tijuana", "Planta Chiapas", "Planta Monterrey", "Planta Guadalajara", 
            "Planta CDMX", "Planta Querétaro", "Planta Puebla", "Planta Mérida", "Planta Hermosillo",
            "Planta Veracruz", "Planta San Luis Potosí", "Planta Saltillo", "Planta Aguascalientes", "Planta León",
            "Planta Cancún", "Planta Chihuahua", "Planta Villahermosa", "Planta Oaxaca", "Planta Mazatlán"
        };
        String[] plantCodes = {
            "PLT-TOL", "PLT-TIJ", "PLT-CHP", "PLT-MTY", "PLT-GDL", 
            "PLT-CDX", "PLT-QRO", "PLT-PUE", "PLT-MER", "PLT-HER",
            "PLT-VER", "PLT-SLP", "PLT-SLT", "PLT-AGS", "PLT-LEO",
            "PLT-CAN", "PLT-CHI", "PLT-VIL", "PLT-OAX", "PLT-MZT"
        };
        String[] plantCities = {
            "Toluca", "Tijuana", "Tuxtla Gutiérrez", "Monterrey", "Guadalajara",
            "CDMX", "Querétaro", "Puebla", "Mérida", "Hermosillo",
            "Veracruz", "San Luis Potosí", "Saltillo", "Aguascalientes", "León",
            "Cancún", "Chihuahua", "Villahermosa", "Oaxaca", "Mazatlán"
        };
        String[] plantStates = {
            "Estado de México", "Baja California", "Chiapas", "Nuevo León", "Jalisco",
            "Ciudad de México", "Querétaro", "Puebla", "Yucatán", "Sonora",
            "Veracruz", "San Luis Potosí", "Coahuila", "Aguascalientes", "Guanajuato",
            "Quintana Roo", "Chihuahua", "Tabasco", "Oaxaca", "Sinaloa"
        };

        String[] firstNames = {"Juan", "Carlos", "José", "Luis", "Pedro", "Miguel", "Fernando", "Jorge", "David", "Roberto", "Alejandro", "Francisco", "Manuel", "Santiago", "Sebastián", "Ricardo", "Eduardo", "Jesús", "Javier", "Daniel"};
        String[] lastNames = {"Pérez", "López", "Gómez", "Rodríguez", "Sánchez", "Martínez", "García", "Fernández", "Díaz", "Álvarez", "Ruiz", "Torres", "Cruz", "Ramírez", "Flores", "Benítez", "Morales", "Ortega", "Castro", "Ramos"};

        String[] brands = {"Kenworth", "Freightliner", "Mercedes-Benz", "Scania", "Volvo", "International"};
        String[] models = {"T680", "Cascadia", "Sprinter", "R450", "VNL", "ProStar"};

        List<Client> allClients = new ArrayList<>();
        List<Vehicle> allVehicles = new ArrayList<>();
        List<Operator> allOperators = new ArrayList<>();

        // Contador global de operadores: recorre TODAS las combinaciones
        // nombre x apellido (20 x 20 = 400) para que ningún chofer se llame
        // igual que otro (evita "Juan Pérez" repetido en cada planta).
        int opGlobal = 0;

        for (int p = 0; p < plantNames.length; p++) {
            String pName = plantNames[p];
            String pCode = plantCodes[p];
            String pCity = plantCities[p];
            String pState = plantStates[p];

            // Save Plant
            Plant plant = Plant.builder()
                    .name(pName)
                    .code(pCode)
                    .city(pCity)
                    .state(pState)
                    .address("Zona Industrial N° " + (100 + p) + ", " + pCity)
                    .active(true)
                    .createdAt(now.minus(45, ChronoUnit.DAYS))
                    .updatedAt(now.minus(45, ChronoUnit.DAYS))
                    .build();
            plantRepository.save(plant);

            String plantSlug = pName.toLowerCase().replace(" ", "_");

            // Create Supervisor for this Plant
            User supervisor = User.builder()
                    .username("super_" + plantSlug)
                    .password(encoder.encode("gearsof2"))
                    .email("supervisor." + plantSlug + "@siglog.com")
                    .role(UserRole.SUPERVISOR)
                    .branch(pName) // Links to Plant Name
                    .fullName("Supervisor " + pCity)
                    .active(true)
                    .createdAt(now)
                    .updatedAt(now)
                    .build();
            userRepository.save(supervisor);

            // Create 1 Client per plant
            Client client = Client.builder()
                    .name("Distribuidora " + pCity + " S.A.")
                    .documentId("MX-CLI-" + pCode.replace("PLT-", "") + "-1001")
                    .contactName("Héctor " + pCity)
                    .email("contacto@dist" + plantSlug.replace("planta_", "") + ".com")
                    .phone("555-001-" + Math.abs(plantSlug.hashCode() % 10000))
                    .address(Address.builder()
                            .street("Av. Principal 405")
                            .city(pCity)
                            .state(pState)
                            .zipCode("50000")
                            .build())
                    .active(true)
                    .createdAt(now.minus(30, ChronoUnit.DAYS))
                    .build();
            clientRepository.save(client);
            allClients.add(client);

            // Create 20 Operators & Vehicles per Plant
            for (int i = 1; i <= 20; i++) {
                // Operator User
                String opUsername = "op_" + plantSlug + "_" + i;
                User opUser = User.builder()
                        .username(opUsername)
                        .password(encoder.encode("gearsof2"))
                        .email(opUsername + "@siglog.com")
                        .role(UserRole.OPERATOR)
                        .fullName(firstNames[opGlobal % firstNames.length] + " " + lastNames[(opGlobal / firstNames.length) % lastNames.length])
                        .branch(pName) // Links to Plant Name
                        .active(true)
                        .createdAt(now)
                        .updatedAt(now)
                        .build();
                userRepository.save(opUser);

                // Operator details (last operator has expired license)
                boolean isExpired = (i == 20);
                Instant licenseExpiry = isExpired ? now.minus(5, ChronoUnit.DAYS) : now.plus(365, ChronoUnit.DAYS);
                OperatorStatus opStatus = isExpired ? OperatorStatus.SUSPENDED : OperatorStatus.AVAILABLE;

                Operator operator = Operator.builder()
                        .userId(opUser.getId())
                        .name(opUser.getFullName())
                        .documentId("MX-OP-" + pCode.replace("PLT-", "") + "-" + (5000 + i))
                        .licenseNumber("LIC-" + pCode.replace("PLT-", "") + "-" + (10000 + i))
                        .licenseType("Federal Tipo " + (i % 3 == 0 ? "B" : i % 3 == 1 ? "A" : "C"))
                        .licenseIssue(now.minus(365 * 2, ChronoUnit.DAYS))
                        .licenseExpiry(licenseExpiry)
                        .phone("811-" + String.format("%06d", Math.abs((plantSlug.hashCode() % 1000 + i * 47) % 1000000)))
                        .email(opUser.getEmail())
                        .branch(pName) // Links to Plant Name
                        .status(opStatus)
                        .active(true)
                        .createdAt(now.minus(30, ChronoUnit.DAYS))
                        .build();
                operatorRepository.save(operator);
                allOperators.add(operator);

                // Vehicle details (vehicle 19 is in maintenance status)
                String type = i % 3 == 0 ? "VAN" : i % 4 == 0 ? "CAMIONETA" : "TRACTOCAMION";
                double capacity = type.equals("TRACTOCAMION") ? 22000.0 : type.equals("VAN") ? 3500.0 : 8000.0;
                VehicleStatus vStatus = (i == 19) ? VehicleStatus.MAINTENANCE : VehicleStatus.AVAILABLE;

                Vehicle vehicle = Vehicle.builder()
                        .plate(pCode.replace("PLT-", "") + "-" + String.format("%03d", i) + "-X")
                        .brand(brands[(i - 1) % brands.length])
                        .model(models[(i - 1) % models.length])
                        .year(2018 + (i % 7))
                        .type(type)
                        .capacityKg(capacity)
                        .odometerKm(50000.0 + i * 8500.0)
                        .fuelType(type.equals("VAN") ? "GASOLINA" : "DIESEL")
                        .branch(pName) // Links to Plant Name
                        .status(vStatus)
                        .active(true)
                        .createdAt(now.minus(60, ChronoUnit.DAYS))
                        .build();
                vehicleRepository.save(vehicle);
                allVehicles.add(vehicle);

                opGlobal++;
            }
        }

        // 4. Seed Route network
        List<Route> routes = new ArrayList<>();
        routes.add(createRouteObj("CDMX-Toluca", "Ciudad de México", "Toluca, Méx", 65.0, 80, 19.4326, -99.1332, 19.2826, -99.6557, now));
        routes.add(createRouteObj("CDMX-Querétaro", "Ciudad de México", "Querétaro, Qro", 220.0, 180, 19.4326, -99.1332, 20.5888, -100.3899, now));
        routes.add(createRouteObj("CDMX-Puebla", "Ciudad de México", "Puebla, Pue", 130.0, 120, 19.4326, -99.1332, 19.0413, -98.2062, now));
        routes.add(createRouteObj("CDMX-Guadalajara", "Ciudad de México", "Guadalajara, Jal", 550.0, 360, 19.4326, -99.1332, 20.6597, -103.3496, now));
        routes.add(createRouteObj("CDMX-Monterrey", "Ciudad de México", "Monterrey, NL", 910.0, 660, 19.4326, -99.1332, 25.6866, -100.3161, now));
        routes.add(createRouteObj("Toluca-Tijuana", "Toluca, Méx", "Tijuana, BC", 2800.0, 2000, 19.2826, -99.6557, 32.5149, -117.0382, now));
        routes.add(createRouteObj("Tijuana-Hermosillo", "Tijuana, BC", "Hermosillo, Son", 690.0, 540, 32.5149, -117.0382, 29.0730, -110.9559, now));
        routes.add(createRouteObj("Chiapas-Puebla", "Chiapas (Tuxtla)", "Puebla, Pue", 820.0, 600, 16.7569, -93.1292, 19.0413, -98.2062, now));
        routes.add(createRouteObj("Mérida-CDMX", "Mérida, Yuc", "Ciudad de México", 1300.0, 960, 20.9674, -89.5926, 19.4326, -99.1332, now));
        routes.add(createRouteObj("Hermosillo-Monterrey", "Hermosillo, Son", "Monterrey, NL", 1350.0, 1000, 29.0730, -110.9559, 25.6866, -100.3161, now));
        routes.add(createRouteObj("Monterrey-Tijuana", "Monterrey, NL", "Tijuana, BC", 2300.0, 1600, 25.6866, -100.3161, 32.5149, -117.0382, now));
        routes.add(createRouteObj("Guadalajara-Colima", "Guadalajara, Jal", "Colima, Col", 200.0, 150, 20.6597, -103.3496, 19.2433, -103.7250, now));
        routes.add(createRouteObj("CDMX-Veracruz", "Ciudad de México", "Veracruz, Ver", 400.0, 300, 19.4326, -99.1332, 19.1738, -96.1342, now));
        routes.add(createRouteObj("Querétaro-SLP", "Querétaro, Qro", "San Luis Potosí, SLP", 200.0, 150, 20.5888, -100.3899, 22.1565, -100.9855, now));
        routes.add(createRouteObj("Monterrey-Saltillo", "Monterrey, NL", "Saltillo, Coah", 90.0, 80, 25.6866, -100.3161, 25.4232, -101.0053, now));
        routeRepository.saveAll(routes);

        // 5. Seed Historical and Active Deliveries
        List<Delivery> deliveries = new ArrayList<>();
        List<FuelRecord> fuelRecords = new ArrayList<>();
        List<MaintenanceRecord> maintenanceRecords = new ArrayList<>();
        List<AuditLog> auditLogs = new ArrayList<>();

        for (int b = 0; b < plantNames.length; b++) {
            String branch = plantNames[b];
            Client client = allClients.get(b);
            String searchCity = plantCities[b];

            // Find matching route or fallback
            Route activeRoute = null;
            for (Route r : routes) {
                if (r.getName().contains("CDMX-" + searchCity) || r.getName().contains(searchCity + "-CDMX") || r.getName().contains(searchCity)) {
                    activeRoute = r;
                    break;
                }
            }
            if (activeRoute == null) {
                activeRoute = routes.get(0);
            }

            int baseIndex = b * 20;

            // Operator 1: Completed Delivery + Active Delivery
            Operator op1 = allOperators.get(baseIndex);
            Vehicle veh1 = allVehicles.get(baseIndex);

            String codePrefix = plantCodes[b].replace("PLT-", "");

            // Completed delivery
            Delivery completedDlv = Delivery.builder()
                    .deliveryCode("DLV-" + codePrefix + "-1001")
                    .clientId(client.getId())
                    .routeId(activeRoute.getId())
                    .vehicleId(veh1.getId())
                    .operatorId(op1.getId())
                    .date(now.minus(5, ChronoUnit.DAYS))
                    .scheduledTime("08:00")
                    .estimatedDurationMin(activeRoute.getEstimatedDurationMin())
                    .actualDurationMin(activeRoute.getEstimatedDurationMin() - 10)
                    .delayMin(0)
                    .delayReason("NINGUNA")
                    .status(DeliveryStatus.ENTREGADO)
                    .incidents(List.of())
                    .createdAt(now.minus(5, ChronoUnit.DAYS))
                    .updatedAt(now.minus(5, ChronoUnit.DAYS))
                    .build();
            deliveries.add(completedDlv);

            // Active delivery
            Delivery activeDlv = Delivery.builder()
                    .deliveryCode("DLV-" + codePrefix + "-1002")
                    .clientId(client.getId())
                    .routeId(activeRoute.getId())
                    .vehicleId(veh1.getId())
                    .operatorId(op1.getId())
                    .date(now)
                    .scheduledTime("09:00")
                    .estimatedDurationMin(activeRoute.getEstimatedDurationMin())
                    .delayMin(0)
                    .delayReason("NINGUNA")
                    .status(DeliveryStatus.EN_RUTA)
                    .departedAt(now.minus(1, ChronoUnit.HOURS))
                    .incidents(new ArrayList<>())
                    .createdAt(now)
                    .updatedAt(now)
                    .build();
            deliveries.add(activeDlv);

            // Set Operator 1 & Vehicle 1 status to ACTIVE to match delivery status
            op1.setStatus(OperatorStatus.ACTIVE);
            operatorRepository.save(op1);
            veh1.setStatus(VehicleStatus.ACTIVE);
            vehicleRepository.save(veh1);

            // Operator 2: 2 Completed Deliveries
            Operator op2 = allOperators.get(baseIndex + 1);
            Vehicle veh2 = allVehicles.get(baseIndex + 1);

            deliveries.add(Delivery.builder()
                    .deliveryCode("DLV-" + codePrefix + "-1003")
                    .clientId(client.getId())
                    .routeId(activeRoute.getId())
                    .vehicleId(veh2.getId())
                    .operatorId(op2.getId())
                    .date(now.minus(10, ChronoUnit.DAYS))
                    .scheduledTime("07:00")
                    .estimatedDurationMin(activeRoute.getEstimatedDurationMin())
                    .actualDurationMin(activeRoute.getEstimatedDurationMin() + 5)
                    .delayMin(0)
                    .delayReason("NINGUNA")
                    .status(DeliveryStatus.ENTREGADO)
                    .incidents(List.of())
                    .createdAt(now.minus(10, ChronoUnit.DAYS))
                    .updatedAt(now.minus(10, ChronoUnit.DAYS))
                    .build());

            deliveries.add(Delivery.builder()
                    .deliveryCode("DLV-" + codePrefix + "-1004")
                    .clientId(client.getId())
                    .routeId(activeRoute.getId())
                    .vehicleId(veh2.getId())
                    .operatorId(op2.getId())
                    .date(now.minus(8, ChronoUnit.DAYS))
                    .scheduledTime("10:00")
                    .estimatedDurationMin(activeRoute.getEstimatedDurationMin())
                    .actualDurationMin(activeRoute.getEstimatedDurationMin() - 5)
                    .delayMin(0)
                    .delayReason("NINGUNA")
                    .status(DeliveryStatus.ENTREGADO)
                    .incidents(List.of())
                    .createdAt(now.minus(8, ChronoUnit.DAYS))
                    .updatedAt(now.minus(8, ChronoUnit.DAYS))
                    .build());

            // Operator 3: Completed Delivery with Incidents
            Operator op3 = allOperators.get(baseIndex + 2);
            Vehicle veh3 = allVehicles.get(baseIndex + 2);

            deliveries.add(Delivery.builder()
                    .deliveryCode("DLV-" + codePrefix + "-1005")
                    .clientId(client.getId())
                    .routeId(activeRoute.getId())
                    .vehicleId(veh3.getId())
                    .operatorId(op3.getId())
                    .date(now.minus(12, ChronoUnit.DAYS))
                    .scheduledTime("08:30")
                    .estimatedDurationMin(activeRoute.getEstimatedDurationMin())
                    .actualDurationMin(activeRoute.getEstimatedDurationMin() + 15)
                    .delayMin(15)
                    .delayReason("TRAFICO")
                    .status(DeliveryStatus.ENTREGADO)
                    .incidents(List.of(
                            Incident.builder()
                                    .time(now.minus(12, ChronoUnit.DAYS).plus(1, ChronoUnit.HOURS))
                                    .type("TRAFICO")
                                    .description("Tránsito denso en autopista de acceso.")
                                    .build()
                    ))
                    .createdAt(now.minus(12, ChronoUnit.DAYS))
                    .updatedAt(now.minus(12, ChronoUnit.DAYS))
                    .build());

            // Operator 4: Pending Delivery
            Operator op4 = allOperators.get(baseIndex + 3);
            Vehicle veh4 = allVehicles.get(baseIndex + 3);

            deliveries.add(Delivery.builder()
                    .deliveryCode("DLV-" + codePrefix + "-1006")
                    .clientId(client.getId())
                    .routeId(activeRoute.getId())
                    .vehicleId(veh4.getId())
                    .operatorId(op4.getId())
                    .date(now.plus(1, ChronoUnit.DAYS))
                    .scheduledTime("09:00")
                    .estimatedDurationMin(activeRoute.getEstimatedDurationMin())
                    .delayMin(0)
                    .delayReason("NINGUNA")
                    .status(DeliveryStatus.PENDING)
                    .incidents(new ArrayList<>())
                    .createdAt(now)
                    .updatedAt(now)
                    .build());

            // Fuel Records for Vehicle 1 & 2
            fuelRecords.add(FuelRecord.builder()
                    .vehicleId(veh1.getId())
                    .date(now.minus(12, ChronoUnit.DAYS))
                    .liters(200.0)
                    .cost(4800.0)
                    .odometerKm(veh1.getOdometerKm() - 2500)
                    .fuelType(veh1.getFuelType())
                    .gasStation("Gasolinera " + searchCity + " Centro")
                    .fuelEfficiency(5.2)
                    .status("APPROVED")
                    .build());

            fuelRecords.add(FuelRecord.builder()
                    .vehicleId(veh2.getId())
                    .date(now.minus(9, ChronoUnit.DAYS))
                    .liters(180.0)
                    .cost(4320.0)
                    .odometerKm(veh2.getOdometerKm() - 1200)
                    .fuelType(veh2.getFuelType())
                    .gasStation("Pemex " + searchCity + " Autopista")
                    .fuelEfficiency(5.1)
                    .status("APPROVED")
                    .build());

            // Maintenance Records
            maintenanceRecords.add(MaintenanceRecord.builder()
                    .vehicleId(veh3.getId())
                    .type(MaintenanceType.PREVENTIVE)
                    .date(now.minus(15, ChronoUnit.DAYS))
                    .odometerKm(veh3.getOdometerKm() - 3000)
                    .description("Servicio preventivo general, cambio de aceite y filtros.")
                    .cost(7500.0)
                    .provider("Taller Autorizado " + searchCity)
                    .nextMaintenanceDate(now.plus(45, ChronoUnit.DAYS))
                    .status(MaintenanceStatus.COMPLETED)
                    .alertTriggered(false)
                    .build());

            // Corrective Maintenance for Vehicle 19 (in MAINTENANCE status)
            Vehicle veh19 = allVehicles.get(baseIndex + 18);
            maintenanceRecords.add(MaintenanceRecord.builder()
                    .vehicleId(veh19.getId())
                    .type(MaintenanceType.CORRECTIVE)
                    .date(now.minus(1, ChronoUnit.DAYS))
                    .odometerKm(veh19.getOdometerKm())
                    .description("Reparación de sistema de frenos y suspensión.")
                    .cost(12000.0)
                    .provider("Taller Multimarca " + searchCity)
                    .nextMaintenanceDate(now.plus(90, ChronoUnit.DAYS))
                    .status(MaintenanceStatus.SCHEDULED)
                    .alertTriggered(false)
                    .build());

            // Audit Log
            auditLogs.add(AuditLog.builder()
                    .userId(admin.getId())
                    .username(admin.getUsername())
                    .action("CREATE")
                    .entityName("USER")
                    .entityId(op1.getUserId())
                    .changeDetails("Created operator user " + op1.getName() + " for plant " + branch)
                    .timestamp(now.minus(29, ChronoUnit.DAYS))
                    .build());
        }

        deliveryRepository.saveAll(deliveries);
        fuelRecordRepository.saveAll(fuelRecords);
        maintenanceRecordRepository.saveAll(maintenanceRecords);
        auditLogRepository.saveAll(auditLogs);
    }

    private Route createRouteObj(String name, String origin, String destination, double distance, int duration, double lat1, double lng1, double lat2, double lng2, Instant now) {
        return Route.builder()
                .name(name)
                .origin(origin)
                .destination(destination)
                .distanceKm(distance)
                .estimatedDurationMin(duration)
                .originLat(lat1)
                .originLng(lng1)
                .destinationLat(lat2)
                .destinationLng(lng2)
                .geometry(makeLineString(lat1, lng1, lat2, lng2))
                .baseFrequency(10)
                .active(true)
                .createdAt(now.minus(40, ChronoUnit.DAYS))
                .build();
    }

    private String makeLineString(double lat1, double lng1, double lat2, double lng2) {
        return String.format("{\"type\":\"LineString\",\"coordinates\":[[%f,%f],[%f,%f]]}", lng1, lat1, lng2, lat2);
    }
}
