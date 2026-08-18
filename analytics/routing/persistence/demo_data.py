# Dataset de demostración interna para la PoC del módulo de ruteo

DEMO_NODES = {
    "CDMX": {"lat": 19.4326, "lng": -99.1332},
    "Puebla": {"lat": 19.0413, "lng": -98.2062},
    "Querétaro": {"lat": 20.5888, "lng": -100.3899},
    "Guadalajara": {"lat": 20.6790, "lng": -103.3496},
    "Monterrey": {"lat": 25.6866, "lng": -100.3161},
    "Saltillo": {"lat": 25.4232, "lng": -101.0053},
    "San Luis Potosí": {"lat": 22.1565, "lng": -100.9855},
    "León": {"lat": 21.1256, "lng": -101.6807},
    "Aguascalientes": {"lat": 21.8853, "lng": -102.2916},
    "Torreón": {"lat": 25.5439, "lng": -103.4068},
    "Chihuahua": {"lat": 28.6330, "lng": -106.0691},
    "Juárez": {"lat": 31.6904, "lng": -106.4245},
    "Tijuana": {"lat": 32.5149, "lng": -117.0382},
    "Hermosillo": {"lat": 29.0730, "lng": -110.9559},
    "Culiacán": {"lat": 24.8091, "lng": -107.3858},
    "Mazatlán": {"lat": 23.2166, "lng": -106.4111},
    "Reynosa": {"lat": 26.0924, "lng": -98.2778},
    "Tampico": {"lat": 22.2878, "lng": -97.8610},
    "Veracruz": {"lat": 19.1738, "lng": -96.1342},
    "Coatzacoalcos": {"lat": 18.1402, "lng": -94.4608},
    "Villahermosa": {"lat": 17.9892, "lng": -92.9475},
    "Ciudad del Carmen": {"lat": 18.6416, "lng": -91.8211},
    "Campeche": {"lat": 19.8301, "lng": -90.5349},
    "Mérida": {"lat": 20.9674, "lng": -89.5926},
    "Colima": {"lat": 19.2452, "lng": -103.7241}
}

DEMO_EDGES = [
    # CDMX connections
    ("CDMX", "Puebla", 127.0, 110),
    ("CDMX", "Querétaro", 218.0, 160),
    ("CDMX", "Veracruz", 397.0, 300),
    # Puebla connections
    ("Puebla", "Veracruz", 280.0, 210),
    # Querétaro connections
    ("Querétaro", "San Luis Potosí", 203.0, 150),
    ("Querétaro", "León", 128.0, 95),
    # León connections
    ("León", "Aguascalientes", 126.0, 90),
    ("León", "Guadalajara", 220.0, 160),
    # Aguascalientes connections
    ("Aguascalientes", "San Luis Potosí", 170.0, 130),
    # Guadalajara connections
    ("Guadalajara", "Colima", 195.0, 140),
    ("Guadalajara", "Mazatlán", 480.0, 360),
    # San Luis Potosí connections
    ("San Luis Potosí", "Saltillo", 446.0, 320),
    ("San Luis Potosí", "Tampico", 400.0, 300),
    ("San Luis Potosí", "Monterrey", 510.0, 360),
    # Tampico connections
    ("Tampico", "Reynosa", 500.0, 380),
    ("Tampico", "Veracruz", 480.0, 390),
    # Monterrey connections
    ("Monterrey", "Saltillo", 85.0, 60),
    ("Monterrey", "Reynosa", 220.0, 150),
    # Saltillo connections
    ("Saltillo", "Torreón", 260.0, 190),
    # Torreón connections
    ("Torreón", "Chihuahua", 470.0, 330),
    ("Torreón", "Mazatlán", 495.0, 380),
    # Chihuahua connections
    ("Chihuahua", "Juárez", 360.0, 240),
    # Tijuana connections
    ("Tijuana", "Hermosillo", 690.0, 480),
    # Hermosillo connections
    ("Hermosillo", "Chihuahua", 720.0, 540),
    ("Hermosillo", "Culiacán", 680.0, 500),
    # Culiacán connections
    ("Culiacán", "Mazatlán", 220.0, 160),
    # Veracruz -> Mérida coastal highway segments (over land, not sea)
    ("Veracruz", "Coatzacoalcos", 310.0, 240),
    ("Coatzacoalcos", "Villahermosa", 175.0, 130),
    ("Villahermosa", "Ciudad del Carmen", 170.0, 140),
    ("Ciudad del Carmen", "Campeche", 210.0, 160),
    ("Campeche", "Mérida", 175.0, 130),
]
