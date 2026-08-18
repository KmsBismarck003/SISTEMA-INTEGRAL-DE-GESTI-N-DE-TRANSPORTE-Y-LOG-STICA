"""
SERVICIO DE APLICACIÓN DEL RUTEO (orquestador)
==============================================

¿Qué hace?
    Orquesta el flujo completo de cálculo y recomendación de rutas:

        calculate_and_recommend():
            1. Calcula la ruta por DISTANCIA (Dijkstra).
            2. Calcula la ruta por TIEMPO (Dijkstra).
            3. Convierte cada ruta en una "alternativa" (OptimizationAlternative).
            4. Las puntúa y ordena con el recomendador ML (vehículo + operador).
            5. Arma una recomendación final (OptimizationRecommendation) con la
               mejor opción y un motivo legible.
            6. Guarda la recomendación en MongoDB (dijkstra_recommendations).

        accept_recommendation() / reject_recommendation():
            Permiten aprobar o rechazar una recomendación (cambian su status y
            guardan el usuario y la marca de tiempo de la decisión).

        get_history():      historial de todas las recomendaciones.
        get_available_nodes(): ciudades disponibles para el selector del frontend.
        get_active_vehicles() / get_active_operators(): listas activas.
"""
from datetime import datetime
from typing import List, Dict, Any, Optional
from routing.graph.manager import GraphManager, normalize_node_name
from routing.optimization.dijkstra import DijkstraOptimizer
from routing.ml.recommender import MLRouteRecommender
from routing.persistence.repository import RoutingRepository
from routing.domain.models import OptimizationRecommendation, OptimizationAlternative

class RoutingApplicationService:
    def __init__(self):
        """Arma las piezas del módulo: repositorio, grafo, optimizador y recomendador."""
        self.repo = RoutingRepository()
        self.gm = GraphManager(self.repo)
        self.optimizer = DijkstraOptimizer(self.gm)
        self.recommender = MLRouteRecommender(self.repo)

    def calculate_and_recommend(
        self,
        origin: str,
        destination: str,
        criterion: str = "distancia",
        vehicle_id: Optional[str] = None,
        operator_id: Optional[str] = None,
        username: str = "SYSTEM"
    ) -> OptimizationRecommendation:
        """Calcula la ruta por distancia y por tiempo, las puntúa con ML y arma la
        recomendación final. La guarda en la BD y la devuelve."""
        # Refresca el grafo en caso de que las rutas hayan cambiado en MongoDB.
        self.gm.build_graph()

        # 1. Calcula la ruta por distancia.
        try:
            path_dist = self.optimizer.calculate_path(origin, destination, criterion="distancia")
        except ValueError as e:
            raise e

        # 2. Calcula la ruta por tiempo.
        try:
            path_time = self.optimizer.calculate_path(origin, destination, criterion="tiempo")
        except ValueError as e:
            # Si el cálculo por tiempo falla pero el de distancia funcionó, se usa distancia.
            path_time = path_dist

        # Coordenadas de origen/destino (por defecto CDMX si no existen).
        origin_coords = self.gm.get_node_coords(normalize_node_name(origin)) or (19.4326, -99.1332)
        dest_coords = self.gm.get_node_coords(normalize_node_name(destination)) or (19.4326, -99.1332)

        # Alternativa por distancia.
        alt_dist = OptimizationAlternative(
            name="Ruta Dijkstra por Distancia",
            origin=origin,
            destination=destination,
            originLat=origin_coords[0],
            originLng=origin_coords[1],
            destinationLat=dest_coords[0],
            destinationLng=dest_coords[1],
            distanceKm=path_dist["distanceKm"],
            estimatedDurationMin=path_dist["estimatedDurationMin"],
            geometry=path_dist["geometry"],
            provider="DIJKSTRA"
        )

        # Alternativa por tiempo.
        alt_time = OptimizationAlternative(
            name="Ruta Dijkstra por Tiempo",
            origin=origin,
            destination=destination,
            originLat=origin_coords[0],
            originLng=origin_coords[1],
            destinationLat=dest_coords[0],
            destinationLng=dest_coords[1],
            distanceKm=path_time["distanceKm"],
            estimatedDurationMin=path_time["estimatedDurationMin"],
            geometry=path_time["geometry"],
            provider="DIJKSTRA"
        )

        # Une duplicados: si ambas rutas coinciden en distancia y duración, solo
        # se ofrece una alternativa única.
        alternatives = []
        if alt_dist.distanceKm == alt_time.distanceKm and alt_dist.estimatedDurationMin == alt_time.estimatedDurationMin:
            alt_dist.name = "Ruta Dijkstra Única"
            alternatives.append(alt_dist)
        else:
            alternatives.append(alt_dist)
            alternatives.append(alt_time)

        # 3. Puntúa las alternativas con el recomendador ML, considerando el
        #    vehículo y el operador seleccionados.
        self.recommender.train_model()
        scored_alternatives = self.recommender.score_alternatives(alternatives, vehicle_id, operator_id)

        # 4. Recomendación y motivo.
        best_alt = scored_alternatives[0]

        # Explicación del uso o no de ML.
        is_ml_used = best_alt.scoringFactors.get("isMlUsed", False)
        ml_note = " (Estimación ajustada mediante modelo predictivo ML)." if is_ml_used else " (Datos históricos de entregas insuficientes para predicción ML)."

        # Notas de desempeño si el vehículo/operador tienen historial de retrasos.
        perf_notes = []
        if vehicle_id:
            v_delay = self.recommender.vehicle_delay_factors.get(str(vehicle_id), 0.0)
            if v_delay > 15:
                perf_notes.append("la unidad seleccionada presenta historial de retrasos")
        if operator_id:
            o_delay = self.recommender.operator_delay_factors.get(str(operator_id), 0.0)
            if o_delay > 15:
                perf_notes.append("el operador seleccionado presenta historial de demoras")

        perf_note_str = f" Nota: {', y '.join(perf_notes)}." if perf_notes else ""

        if "Tiempo" in best_alt.name or criterion == "tiempo":
            reason = f"Es la alternativa con menor tiempo estimado y mejor puntuación logística.{ml_note}{perf_note_str}"
        else:
            reason = f"Es la alternativa con menor distancia total, lo que reduce costos operativos y consumo de combustible.{ml_note}{perf_note_str}"

        recommendation = OptimizationRecommendation(
            origin=origin,
            destination=destination,
            originLat=origin_coords[0],
            originLng=origin_coords[1],
            destinationLat=dest_coords[0],
            destinationLng=dest_coords[1],
            alternatives=scored_alternatives,
            status="PENDING",
            requestedBy=username,
            recommendationReason=reason,
            criterio=criterion,
            vehicleId=vehicle_id,
            operatorId=operator_id,
            active=True
        )

        # Guarda la recomendación.
        self.repo.save_recommendation(recommendation)
        return recommendation

    def accept_recommendation(self, rec_id: str, alternative_index: int, username: str = "SYSTEM") -> Optional[OptimizationRecommendation]:
        """Marca una recomendación como ACEPTADA y guarda la alternativa elegida."""
        rec = self.repo.get_recommendation(rec_id)
        if not rec:
            return None

        if alternative_index < 0 or alternative_index >= len(rec.alternatives):
            raise ValueError("Índice de alternativa inválido.")

        updates = {
            "status": "ACCEPTED",
            "selectedAlternativeIndex": alternative_index,
            "decisionTimestamp": datetime.utcnow(),
            "requestedBy": username
        }

        self.repo.update_recommendation(rec_id, updates)
        return self.repo.get_recommendation(rec_id)

    def reject_recommendation(self, rec_id: str, username: str = "SYSTEM") -> Optional[OptimizationRecommendation]:
        """Marca una recomendación como RECHAZADA."""
        rec = self.repo.get_recommendation(rec_id)
        if not rec:
            return None

        updates = {
            "status": "REJECTED",
            "decisionTimestamp": datetime.utcnow(),
            "requestedBy": username
        }

        self.repo.update_recommendation(rec_id, updates)
        return self.repo.get_recommendation(rec_id)

    def get_history(self) -> List[OptimizationRecommendation]:
        """Devuelve todo el historial de recomendaciones (de más reciente a más antigua)."""
        return self.repo.get_all_recommendations()

    def get_available_nodes(self) -> List[Dict[str, Any]]:
        """Devuelve las ciudades disponibles para el selector de origen/destino."""
        self.gm.build_graph()
        return self.gm.get_nodes()

    def get_active_vehicles(self) -> List[Dict[str, Any]]:
        """Devuelve los vehículos activos de la base operacional."""
        if not self.repo._is_connected():
            return []
        try:
            cursor = self.repo.db["vehicles"].find({"active": True})
            vehicles_list = []
            for v in cursor:
                vehicles_list.append({
                    "id": str(v["_id"]),
                    "plate": v.get("plate", ""),
                    "brand": v.get("brand", ""),
                    "model": v.get("model", ""),
                    "type": v.get("type", ""),
                    "branch": v.get("branch", "")
                })
            return sorted(vehicles_list, key=lambda x: x["plate"])
        except Exception as e:
            print(f"Error fetching active vehicles: {e}")
            return []

    def get_active_operators(self) -> List[Dict[str, Any]]:
        """Devuelve los operadores activos de la base operacional."""
        if not self.repo._is_connected():
            return []
        try:
            cursor = self.repo.db["operators"].find({"active": True})
            operators_list = []
            for op in cursor:
                operators_list.append({
                    "id": str(op["_id"]),
                    "name": op.get("name", ""),
                    "licenseNumber": op.get("licenseNumber", ""),
                    "branch": op.get("branch", "")
                })
            return sorted(operators_list, key=lambda x: x["name"])
        except Exception as e:
            print(f"Error fetching active operators: {e}")
            return []
