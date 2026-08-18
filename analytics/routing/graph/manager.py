"""
ADMINISTRADOR DEL GRAFO DE RUTEO (GraphManager)
===============================================

¿Qué hace?
    Construye y mantiene el grafo dirigido (networkx.DiGraph) de ciudades y
    carreteras usado por el algoritmo de Dijkstra. Cada nodo es una ciudad y cada
    arista tiene peso "distance" (km) y "duration" (min).

¿Para qué sirve?
    Centraliza la construcción del grafo, la normalización de nombres y la
    consulta de coordenadas, de modo que los demás módulos de ruteo no tengan que
    saber cómo se arma el mapa.

¿Cómo se construye?
    1. Carga los nodos y aristas de demostración (routing/persistence/demo_data.py).
    2. Los enriquece/sobreescribe con las rutas activas de la base de datos.
    3. Valida la verosimilitud física de cada ruta con la distancia Haversine
       (línea recta): si una ruta declara menos del 85% de la distancia en línea
       recta, es físicamente imposible y se descarta para no corromper el ruteo.
"""
import networkx as nx
import unicodedata
from typing import Dict, Any, List, Tuple, Optional
from routing.persistence.demo_data import DEMO_NODES, DEMO_EDGES
from routing.persistence.repository import RoutingRepository

def normalize_node_name(name: str) -> str:
    """Normaliza el nombre de una ciudad para usarlo como clave del grafo:
    quita acentos, pasa a minúsculas, recorta espacios y mapea variaciones
    comunes (ej. "Ciudad de México" -> "cdmx"). Retorna el nombre original
    capitalizado si no coincide con ningún mapeo."""
    if not name:
        return ""
    # Quita acentos, minúsculas y recorta espacios.
    normalized = "".join(
        c for c in unicodedata.normalize("NFD", name.strip())
        if unicodedata.category(c) != "Mn"
    ).lower()

    # Mapeos comunes para variaciones de escritura.
    if normalized in ("cdmx", "ciudad de mexico", "ciudad de mexico, mexico", "mexico df"):
        return "cdmx"
    if "queretaro" in normalized:
        return "querétaro"
    if "san luis potosi" in normalized:
        return "san luis potosí"
    if "leon" in normalized:
        return "león"
    if "culiacan" in normalized:
        return "culiacán"
    if "mazatlan" in normalized:
        return "mazatlán"
    if "merida" in normalized:
        return "mérida"
    if "juarez" in normalized:
        return "juárez"
    if "torreon" in normalized:
        return "torreón"

    # Capitalización estándar para salidas legibles.
    return name.strip()

class GraphManager:
    def __init__(self, repo: Optional[RoutingRepository] = None):
        self.repo = repo or RoutingRepository()
        self.graph = nx.DiGraph()
        self.node_metadata = {}  # Nombre normalizado -> Nombre original y coordenadas.
        self.build_graph()

    def build_graph(self):
        """(Re)construye el grafo desde cero. Se puede llamar de nuevo para
        refrescar el grafo si las rutas de MongoDB cambiaron."""
        self.graph.clear()
        self.node_metadata.clear()

        # 1. Carga los nodos y aristas estáticos de demostración.
        for name, coords in DEMO_NODES.items():
            norm_name = normalize_node_name(name)
            self.node_metadata[norm_name] = {
                "original_name": name,
                "lat": coords["lat"],
                "lng": coords["lng"]
            }
            self.graph.add_node(norm_name, **self.node_metadata[norm_name])

        for u, v, dist, dur in DEMO_EDGES:
            norm_u = normalize_node_name(u)
            norm_v = normalize_node_name(v)
            # Conexiones bidireccionales para flexibilidad en la búsqueda.
            self.graph.add_edge(norm_u, norm_v, distance=dist, duration=dur)
            self.graph.add_edge(norm_v, norm_u, distance=dist, duration=dur)

        # 2. Enriquece/sobreescribe con las rutas de la base de datos.
        db_routes = self.repo.get_all_db_routes()
        for r in db_routes:
            origin = r.get("origin")
            dest = r.get("destination")
            if not origin or not dest:
                continue

            norm_origin = normalize_node_name(origin)
            norm_dest = normalize_node_name(dest)

            # Guarda coordenadas si la ruta de la BD las trae.
            if r.get("originLat") is not None and r.get("originLng") is not None:
                self.node_metadata[norm_origin] = {
                    "original_name": origin,
                    "lat": r.get("originLat"),
                    "lng": r.get("originLng")
                }
                self.graph.add_node(norm_origin, **self.node_metadata[norm_origin])

            if r.get("destinationLat") is not None and r.get("destinationLng") is not None:
                self.node_metadata[norm_dest] = {
                    "original_name": dest,
                    "lat": r.get("destinationLat"),
                    "lng": r.get("destinationLng")
                }
                self.graph.add_node(norm_dest, **self.node_metadata[norm_dest])

            # Garantiza que los nodos existan (con coordenadas por defecto = CDMX).
            if not self.graph.has_node(norm_origin):
                self.node_metadata[norm_origin] = {"original_name": origin, "lat": 19.4326, "lng": -99.1332}
                self.graph.add_node(norm_origin, **self.node_metadata[norm_origin])
            if not self.graph.has_node(norm_dest):
                self.node_metadata[norm_dest] = {"original_name": dest, "lat": 19.4326, "lng": -99.1332}
                self.graph.add_node(norm_dest, **self.node_metadata[norm_dest])

            # Agrega la arista dirigida con sus pesos.
            dist = r.get("distanceKm", 0.0)
            dur = r.get("estimatedDurationMin", 0)

            # Calcula la distancia en línea recta (Haversine) para detectar rutas
            # de burla físicamente imposibles.
            meta_origin = self.node_metadata.get(norm_origin)
            meta_dest = self.node_metadata.get(norm_dest)

            if meta_origin and meta_dest:
                lat1, lng1 = meta_origin["lat"], meta_origin["lng"]
                lat2, lng2 = meta_dest["lat"], meta_dest["lng"]

                # Distancia Haversine (fórmula de distancia entre dos puntos sobre
                # una esfera, usando el radio de la Tierra).
                import math
                R = 6371.0 # Radio de la Tierra en km.
                dlat = math.radians(lat2 - lat1)
                dlon = math.radians(lng2 - lng1)
                a = (math.sin(dlat / 2) ** 2 +
                     math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
                     math.sin(dlon / 2) ** 2)
                c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
                straight_dist = R * c

                # Si la distancia declarada es menor al 85% de la línea recta, es
                # físicamente imposible. Se descarta para evitar corromper el ruteo.
                if dist < straight_dist * 0.85:
                    print(f"Skipping physically impossible mock route: {origin} -> {dest} (Claimed: {dist}km, Straight-line: {round(straight_dist, 1)}km)")
                    continue

            # Actualiza los pesos de la arista o agrega una nueva.
            self.graph.add_edge(norm_origin, norm_dest, distance=dist, duration=dur)
            # Agrega también la dirección inversa para asegurar caminos conectados.
            if not self.graph.has_edge(norm_dest, norm_origin):
                self.graph.add_edge(norm_dest, norm_origin, distance=dist, duration=dur)

    def get_nodes(self) -> List[Dict[str, Any]]:
        """Devuelve la lista de nodos disponibles para los desplegables del frontend
        (id normalizado, nombre original y coordenadas), ordenados alfabéticamente."""
        nodes_list = []
        for norm_name, meta in self.node_metadata.items():
            nodes_list.append({
                "id": norm_name,
                "name": meta["original_name"],
                "lat": meta["lat"],
                "lng": meta["lng"]
            })
        return sorted(nodes_list, key=lambda x: x["name"])

    def get_node_coords(self, norm_name: str) -> Optional[Tuple[float, float]]:
        """Devuelve las coordenadas (lat, lng) de un nodo normalizado, o None."""
        meta = self.node_metadata.get(norm_name)
        if meta:
            return meta["lat"], meta["lng"]
        return None

    def get_node_original_name(self, norm_name: str) -> str:
        """Devuelve el nombre original (legible) de un nodo normalizado."""
        meta = self.node_metadata.get(norm_name)
        if meta:
            return meta["original_name"]
        return norm_name.title()
