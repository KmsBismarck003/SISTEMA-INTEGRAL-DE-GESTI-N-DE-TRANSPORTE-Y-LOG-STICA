"""
RECOMENDADOR ML DE RUTAS
========================

¿Qué hace?
    Toma las alternativas de ruta calculadas por Dijkstra y las PUNTÚA (0-100)
    usando un modelo de machine learning y los historiales de retraso del
    vehículo y del operador seleccionados.

¿Para qué sirve?
    Convierte las rutas "brutas" de Dijkstra en una recomendación priorizada:
    la mejor alternativa para el contexto actual (vehículo, operador, momento).

¿Cómo funciona?
    1. Al construirse, entrena un modelo de regresión lineal con el historial de
       entregas reales (solo las ENTREGADO) para predecir la duración real del
       viaje (ver routing/algorithms/ml_predictor.py). También calcula el retraso
       promedio histórico por vehículo y por operador.
    2. predict_duration(): usa el modelo para estimar la duración real de cada
       alternativa. Si no hay datos suficientes, devuelve la duración estimada.
    3. score_alternatives(): normaliza distancia y duración en puntajes (0-100),
       descuenta puntos si el vehículo/operador tienen historial de retrasos,
       promedia y ordena las alternativas de mejor a peor.
"""
import pandas as pd
import numpy as np
from datetime import datetime
from typing import List, Dict, Any, Tuple, Optional
from routing.persistence.repository import RoutingRepository
from routing.domain.models import OptimizationAlternative
from routing.algorithms.ml_predictor import train_linear_model, predict_duration as ml_predict_duration

class MLRouteRecommender:
    def __init__(self, repo: RoutingRepository):
        """Recibe el repositorio y entrena el modelo al momento de la construcción."""
        self.repo = repo
        self.model = None
        self.is_trained = False
        self.training_message = ""
        self.vehicle_delay_factors = {}  # str(vehicleId) -> retraso medio (min)
        self.operator_delay_factors = {}  # str(operatorId) -> retraso medio (min)
        self.train_model()

    def train_model(self):
        """Entrena el modelo de predicción de duración con el historial real de
        entregas. Si hay menos de 15 entregas, no entrena (is_trained=False)."""
        try:
            deliveries = self.repo.get_all_db_deliveries()
            if len(deliveries) < 15:
                self.is_trained = False
                self.training_message = "Datos históricos insuficientes para predicción."
                return

            # Calcula el retraso promedio histórico de cada vehículo y operador
            # (diferencia entre duración real y estimada de cada entrega).
            vehicle_delays = {}
            operator_delays = {}

            for d in deliveries:
                actual_dur = d.get("actualDurationMin")
                est_dur = d.get("estimatedDurationMin")

                if actual_dur is not None and est_dur is not None and actual_dur > 0 and est_dur > 0:
                    delay = actual_dur - est_dur

                    vid = str(d.get("vehicleId")) if d.get("vehicleId") else None
                    if vid and vid != "None":
                        vehicle_delays.setdefault(vid, []).append(delay)

                    oid = str(d.get("operatorId")) if d.get("operatorId") else None
                    if oid and oid != "None":
                        operator_delays.setdefault(oid, []).append(delay)

            # Promedios de retraso por vehículo y operador.
            self.vehicle_delay_factors = {vid: sum(delays)/len(delays) for vid, delays in vehicle_delays.items()}
            self.operator_delay_factors = {oid: sum(delays)/len(delays) for oid, delays in operator_delays.items()}

            # Construcción del set de entrenamiento con las características de cada
            # entrega (distancia, duración estimada, hora, día, incidencias, factores).
            data = []
            routes_in_db = {str(r["_id"]): r for r in self.repo.get_all_db_routes()}

            for d in deliveries:
                actual_dur = d.get("actualDurationMin")
                est_dur = d.get("estimatedDurationMin")

                # Se necesita la duración real para entrenar.
                if actual_dur is None or actual_dur <= 0 or est_dur is None or est_dur <= 0:
                    continue

                route_id = str(d.get("routeId"))
                route = routes_in_db.get(route_id)
                distance = route.get("distanceKm", 0.0) if route else 0.0
                if distance <= 0:
                    distance = est_dur * 1.25  # Aproximación grosera si falta la distancia.

                # Hora programada del viaje.
                scheduled_str = d.get("scheduledTime", "08:00")
                try:
                    hour = int(scheduled_str.split(":")[0])
                except Exception:
                    hour = 8

                # Día de la semana a partir de la fecha de la entrega.
                date_val = d.get("date")
                if isinstance(date_val, str):
                    try:
                        dt = datetime.fromisoformat(date_val.replace("Z", "+00:00"))
                        day_of_week = dt.weekday()
                    except Exception:
                        day_of_week = 0
                elif isinstance(date_val, datetime):
                    day_of_week = date_val.weekday()
                else:
                    day_of_week = 0

                num_incidents = len(d.get("incidents", []))

                vid = str(d.get("vehicleId")) if d.get("vehicleId") else None
                oid = str(d.get("operatorId")) if d.get("operatorId") else None

                v_delay = self.vehicle_delay_factors.get(vid, 0.0) if vid else 0.0
                o_delay = self.operator_delay_factors.get(oid, 0.0) if oid else 0.0

                data.append({
                    "distance": distance,
                    "estimated_duration": est_dur,
                    "hour": hour,
                    "day_of_week": day_of_week,
                    "num_incidents": num_incidents,
                    "vehicle_delay_factor": v_delay,
                    "operator_delay_factor": o_delay,
                    "actual_duration": actual_dur
                })

            df = pd.DataFrame(data)

            # Se delega el entrenamiento del modelo al paquete de algoritmos.
            self.model, msg = train_linear_model(df)
            self.is_trained = (self.model is not None)
            self.training_message = msg

        except Exception as e:
            self.is_trained = False
            self.training_message = f"Error al entrenar modelo: {str(e)}"

    def predict_duration(self, distance_km: float, estimated_min: int, vehicle_id: Optional[str] = None, operator_id: Optional[str] = None) -> Tuple[int, str]:
        """
        Predice la duración real del viaje usando el modelo ML si está entrenado;
        si no, devuelve la duración estimada.

        Retorna (duración_predicha_min, mensaje_de_estado).
        """
        if not self.is_trained or self.model is None:
            return estimated_min, "Datos históricos insuficientes para predicción."

        try:
            now = datetime.now()
            hour = now.hour
            day_of_week = now.weekday()

            v_delay = self.vehicle_delay_factors.get(str(vehicle_id), 0.0) if vehicle_id else 0.0
            o_delay = self.operator_delay_factors.get(str(operator_id), 0.0) if operator_id else 0.0

            # Llama a la predicción del paquete de algoritmos.
            pred_min = ml_predict_duration(
                self.model,
                distance=distance_km,
                estimated_min=estimated_min,
                hour=hour,
                day_of_week=day_of_week,
                num_incidents=0,
                vehicle_delay_factor=v_delay,
                operator_delay_factor=o_delay
            )

            # Detalle legible de los factores de retraso aplicados.
            ml_detail = []
            if vehicle_id and abs(v_delay) > 0.01:
                ml_detail.append(f"unidad: {'+' if v_delay >= 0 else ''}{round(v_delay, 1)} min")
            if operator_id and abs(o_delay) > 0.01:
                ml_detail.append(f"chofer: {'+' if o_delay >= 0 else ''}{round(o_delay, 1)} min")

            details_str = f" ({', '.join(ml_detail)})" if ml_detail else ""
            return pred_min, f"Modelo ML activo (Predicción: {pred_min} min basados en trayecto{details_str})."
        except Exception as ex:
            return estimated_min, f"Error en predicción ML: {str(ex)}. Usando valor estimado estándar."

    def score_alternatives(self, alternatives: List[OptimizationAlternative], vehicle_id: Optional[str] = None, operator_id: Optional[str] = None) -> List[OptimizationAlternative]:
        """
        Puntúa y ordena las alternativas de ruta de mejor a peor (0-100).

        La puntuación combina la distancia y la duración predicha (ambas
        normalizadas 0-100) y descuenta puntos si el vehículo/operador tienen
        historial de retrasos. Modifica las alternativas in-place (totalScore,
        scoringFactors) y las devuelve ordenadas descendentemente.
        """
        if not alternatives:
            return []

        # Primero calcula la duración predicha de todas las alternativas.
        predicted_durs = []
        for alt in alternatives:
            pred_dur, ml_status = self.predict_duration(alt.distanceKm, alt.estimatedDurationMin, vehicle_id, operator_id)
            predicted_durs.append((alt, pred_dur, ml_status))

        # Valores mín/máx para normalizar los puntajes.
        min_dist = min(alt.distanceKm for alt in alternatives)
        max_dist = max(alt.distanceKm for alt in alternatives)

        min_dur = min(p[1] for p in predicted_durs)
        max_dur = max(p[1] for p in predicted_durs)

        for alt, predicted_dur, ml_status in predicted_durs:
            # Cálculo del puntaje (0-100). La alternativa con el mejor valor en
            # cada criterio recibe 100; las peores, 50 (base).
            if max_dist == min_dist:
                dist_score = 100.0
            else:
                dist_score = 100.0 - 50.0 * ((alt.distanceKm - min_dist) / (max_dist - min_dist))

            if max_dur == min_dur:
                dur_score = 100.0
            else:
                dur_score = 100.0 - 50.0 * ((predicted_dur - min_dur) / (max_dur - min_dur))

            # Penalización: descuenta puntos si el vehículo/operador tienen un
            # retraso histórico promedio alto (>15 min).
            penalty = 0.0
            if vehicle_id:
                v_delay = self.vehicle_delay_factors.get(str(vehicle_id), 0.0)
                if v_delay > 15: penalty += 5.0
            if operator_id:
                o_delay = self.operator_delay_factors.get(str(operator_id), 0.0)
                if o_delay > 15: penalty += 5.0

            total_score = round(max((dist_score + dur_score) / 2.0 - penalty, 0.0), 1)

            alt.totalScore = total_score
            alt.scoringFactors = {
                "distanceScore": round(dist_score, 1),
                "durationScore": round(dur_score, 1),
                "predictedDurationMin": predicted_dur,
                "mlStatus": ml_status,
                "isMlUsed": self.is_trained
            }

        # Ordena por puntaje total descendente (mejor primero).
        alternatives.sort(key=lambda x: x.totalScore, reverse=True)
        return alternatives
