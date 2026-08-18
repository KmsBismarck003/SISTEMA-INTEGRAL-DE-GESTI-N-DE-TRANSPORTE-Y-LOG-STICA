"""
MÓDULO DE OPTIMIZACIÓN DE RUTAS (Dijkstra + OSRM)
=================================================

¿Qué hace?
    Calcula la ruta óptima entre dos ciudades usando el algoritmo de Dijkstra
    sobre el grafo de carreteras (routing/graph/manager.py) y luego enriquece la
    geometría con las coordenadas reales de carretera obtenidas de la API pública
    de OSRM (Open Source Routing Machine).

¿Para qué sirve?
    Es el corazón del módulo de ruteo: dado un origen y un destino, devuelve la
    ruta más corta por DISTANCIA o por TIEMPO, con su geometría GeoJSON, su
    distancia en km y su duración estimada en minutos.

Flujo:
    1. Valida que origen y destino existan en el grafo.
    2. Ejecuta Dijkstra con el criterio elegido ("distancia" o "tiempo").
    3. Expande la ruta con nodos costeros intermedios para evitar cruzar el mar
       (ver get_coastal_expansion): las rutas costeras del Golfo de México se
       dibujan por tierra, no en línea recta sobre el agua.
    4. Consulta OSRM segmento por segmento para obtener la geometría real de
       carretera; si OSRM falla, dibuja líneas rectas como respaldo.
"""
import json
from typing import Dict, Any, List, Tuple, Optional
from routing.graph.manager import GraphManager, normalize_node_name
from routing.algorithms.dijkstra_solver import run_dijkstra
import networkx as nx
import unicodedata
import urllib.request

def fetch_osrm_route(lat1: float, lng1: float, lat2: float, lng2: float) -> Tuple[Optional[List[List[float]]], Optional[float], Optional[float]]:
    """
    Llama a la API pública de OSRM para obtener las coordenadas reales de la
    carretera, la distancia real (km) y la duración real (min) entre dos puntos.

    Retorna (coords, distance_km, duration_min) o (None, None, None) si falla.
    """
    url = f"https://router.project-osrm.org/route/v1/driving/{lng1},{lat1};{lng2},{lat2}?overview=full&geometries=geojson"
    try:
        req = urllib.request.Request(
            url,
            headers={'User-Agent': 'SIG-LOG-Python/1.0 (contact: admin@siglog.com)'}
        )
        with urllib.request.urlopen(req, timeout=3.0) as response:
            data = json.loads(response.read().decode())
            if data.get("code") == "Ok" and "routes" in data:
                route = data["routes"][0]
                coords = route.get("geometry", {}).get("coordinates")
                distance_km = route.get("distance", 0.0) / 1000.0
                duration_min = route.get("duration", 0.0) / 60.0
                return coords, distance_km, duration_min
    except Exception as e:
        print(f"Error calling OSRM for ({lat1},{lng1}) -> ({lat2},{lng2}): {e}")
    return None, None, None

def clean_node_name(name: str) -> str:
    """
    Normaliza un nombre a solo caracteres alfanuméricos en minúsculas, sin
    acentos, para poder comparar nombres de ciudades de forma robusta
    (ej. "Ciudad del Carmen" -> "ciudaddelcarmen").
    """
    if not name:
        return ""
    normalized = "".join(
        c for c in unicodedata.normalize("NFD", name.strip())
        if unicodedata.category(c) != "Mn"
    ).lower()
    if "mexico" in normalized or "cdmx" in normalized:
        return "cdmx"
    if "carmen" in normalized:
        return "ciudaddelcarmen"
    return "".join(c for c in normalized if c.isalnum())

def get_coastal_expansion(curr: str, nxt: str, node_keys: List[str]) -> List[str]:
    """
    Devuelve la lista de nombres de nodos costeros intermedios (que coinciden con
    las claves reales del grafo) para desviar las rutas alrededor del Golfo de
    México en lugar de cruzar el mar en línea recta.

    Casos cubiertos:
        - Ambos nodos en la costa: se insertan los intermedios de la costa.
        - Salir de la península de Yucatán hacia el interior (oeste).
        - Entrar a la península de Yucatán desde el interior (este).
    """
    # Mapea el nombre limpio de vuelta a la clave real del grafo.
    clean_to_actual = {}
    for key in node_keys:
        clean_to_actual[clean_node_name(key)] = key

    c_curr = clean_node_name(curr)
    c_nxt = clean_node_name(nxt)

    # Cadena costera ordenada de oeste a este (Golfo de México).
    coast_clean = ["veracruz", "coatzacoalcos", "villahermosa", "ciudaddelcarmen", "campeche", "merida"]

    expansion_clean = []
    # Si ambos nodos están en la costa, devolver los intermedios.
    if c_curr in coast_clean and c_nxt in coast_clean:
        idx_curr = coast_clean.index(c_curr)
        idx_nxt = coast_clean.index(c_nxt)
        if abs(idx_curr - idx_nxt) > 1:
            if idx_curr < idx_nxt:
                expansion_clean = coast_clean[idx_curr + 1 : idx_nxt]
            else:
                expansion_clean = list(reversed(coast_clean[idx_nxt + 1 : idx_curr]))

    # Si sale de Yucatán (este a oeste) hacia una ciudad que no es costera.
    elif c_curr in {"merida", "campeche", "ciudaddelcarmen"} and c_nxt not in coast_clean:
        exit_path = get_coastal_expansion(curr, "Veracruz", node_keys)
        expansion_clean = [clean_node_name(x) for x in exit_path] + ["veracruz"]

    # Si entra a Yucatán (oeste a este) desde una ciudad que no es costera.
    elif c_nxt in {"merida", "campeche", "ciudaddelcarmen"} and c_curr not in coast_clean:
        entry_path = get_coastal_expansion("Veracruz", nxt, node_keys)
        expansion_clean = ["veracruz"] + [clean_node_name(x) for x in entry_path]

    return [clean_to_actual[x] for x in expansion_clean if x in clean_to_actual]

class DijkstraOptimizer:
    def __init__(self, graph_manager: GraphManager):
        """Recibe el administrador del grafo (GraphManager) ya construido."""
        self.gm = graph_manager

    def calculate_path(self, origin: str, destination: str, criterion: str = "distancia") -> Dict[str, Any]:
        """
        Calcula la ruta óptima entre origin y destination usando Dijkstra.

        Parámetros:
            origin/destination: nombres de ciudades (se normalizan internamente).
            criterion: "distancia" (peso = distance) o "tiempo" (peso = duration).

        Retorna un dict con nodes, node_names, distanceKm, estimatedDurationMin,
        geometry (GeoJSON), path_description y criterion.

        Lanza ValueError si un nodo no existe o no hay ruta conectada.
        """
        norm_origin = normalize_node_name(origin)
        norm_dest = normalize_node_name(destination)

        # Validación: los puntos deben existir en el grafo.
        if not self.gm.graph.has_node(norm_origin):
            raise ValueError(f"El punto de origen '{origin}' no existe en el grafo de ruteo.")
        if not self.gm.graph.has_node(norm_dest):
            raise ValueError(f"El punto de destino '{destination}' no existe en el grafo de ruteo.")

        # Se elige el atributo de peso según el criterio solicitado.
        weight_attr = "distance" if criterion == "distancia" else "duration"

        try:
            # Se delega la ejecución de Dijkstra al paquete de algoritmos.
            res = run_dijkstra(self.gm.graph, norm_origin, norm_dest, weight=weight_attr)
            path_nodes = res["path_nodes"]
            path_length = res["path_length"]
        except nx.NetworkXNoPath:
            raise ValueError(f"No se pudo encontrar ninguna ruta conectada entre '{origin}' y '{destination}'.")
        except Exception as e:
            raise ValueError(f"Error al calcular la ruta por Dijkstra: {str(e)}")

        # Calcula la distancia y duración totales a lo largo del camino.
        total_distance_km = 0.0
        total_duration_min = 0

        for i in range(len(path_nodes) - 1):
            current_node = path_nodes[i]
            next_node = path_nodes[i+1]
            edge_data = self.gm.graph.get_edge_data(current_node, next_node)
            if edge_data:
                total_distance_km += edge_data.get("distance", 0.0)
                total_duration_min += edge_data.get("duration", 0)

        # Expande la lista de nodos para el renderizado en el mapa, insertando
        # nodos costeros intermedios para evitar cruzar el mar.
        render_nodes = []
        node_keys = list(self.gm.node_metadata.keys())
        for i in range(len(path_nodes)):
            render_nodes.append(path_nodes[i])
            if i < len(path_nodes) - 1:
                curr = path_nodes[i]
                nxt = path_nodes[i+1]
                expansion = get_coastal_expansion(curr, nxt, node_keys)
                render_nodes.extend(expansion)

        # Construye las coordenadas usando OSRM para geometrías de carretera
        # de alta fidelidad; si OSRM no responde, cae a líneas rectas nodo a nodo
        # (protegidas por el desvío costero).
        coordinates = []
        node_names = []

        real_distance_km = 0.0
        real_duration_min = 0.0

        for i in range(len(render_nodes)):
            curr_node = render_nodes[i]
            coords_curr = self.gm.get_node_coords(curr_node)
            if not coords_curr:
                continue

            lat_curr, lng_curr = coords_curr

            if i == 0:
                coordinates.append([lng_curr, lat_curr])

            if i < len(render_nodes) - 1:
                next_node = render_nodes[i+1]
                coords_next = self.gm.get_node_coords(next_node)
                if coords_next:
                    lat_next, lng_next = coords_next
                    # Intenta obtener geometría, distancia y duración reales de OSRM.
                    road_coords, dist_km, dur_min = fetch_osrm_route(lat_curr, lng_curr, lat_next, lng_next)
                    if road_coords:
                        # Agrega las coordenadas de carretera (omite la primera
                        # para no duplicar el punto de inicio del segmento).
                        coordinates.extend(road_coords[1:])
                        real_distance_km += dist_km
                        real_duration_min += dur_min
                    else:
                        # Respaldo: línea recta al siguiente nodo usando los pesos
                        # del grafo, o una aproximación por lat/lng si no hay arista.
                        coordinates.append([lng_next, lat_next])
                        edge_data = self.gm.graph.get_edge_data(curr_node, next_node)
                        if edge_data:
                            real_distance_km += edge_data.get("distance", 0.0)
                            real_duration_min += edge_data.get("duration", 0.0)
                        else:
                            import math
                            approx_dist = math.sqrt((lat_curr - lat_next)**2 + (lng_curr - lng_next)**2) * 111.0
                            real_distance_km += approx_dist
                            real_duration_min += approx_dist * 1.2

        # Nombres originales de los nodos para una descripción legible.
        for node in path_nodes:
            orig_name = self.gm.get_node_original_name(node)
            node_names.append(orig_name)

        # Si OSRM devolvió valores reales, se sobreescriben los totales.
        if real_distance_km > 0.1:
            total_distance_km = real_distance_km
            total_duration_min = real_duration_min

        # Geometría GeoJSON (LineString) para dibujar la ruta en el mapa.
        geometry = {
            "type": "LineString",
            "coordinates": coordinates
        }

        # Representación legible del camino (nombre1 -> nombre2 -> ...).
        path_description = " -> ".join(node_names)

        return {
            "nodes": path_nodes,
            "node_names": node_names,
            "distanceKm": round(total_distance_km, 2),
            "estimatedDurationMin": int(round(total_duration_min)),
            "geometry": json.dumps(geometry),
            "path_description": path_description,
            "criterion": criterion
        }
