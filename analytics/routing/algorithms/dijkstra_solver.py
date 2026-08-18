"""
ALGORITMO: SOLUCIONADOR DIJKSTRA (wrapper de NetworkX)
======================================================

¿Qué hace?
    Ejecuta el algoritmo de camino más corto de Dijkstra sobre un grafo dirigido
    de NetworkX, usando el atributo de peso indicado ("distance" o "duration").

¿Para qué sirve?
    Es la implementación de bajo nivel que usa el módulo de optimización de
    rutas (routing/optimization/dijkstra.py). Se mantiene separada para que el
    solver concreto sea intercambiable si algún día se quiere sustituir el
    algoritmo o la librería de grafos.
"""
import networkx as nx
from typing import Dict, Any, List

def run_dijkstra(graph: nx.DiGraph, source: str, target: str, weight: str) -> Dict[str, Any]:
    """
    Calcula la ruta más corta entre source y target usando Dijkstra.

    Parámetros:
        graph (nx.DiGraph): grafo dirigido con aristas ponderadas.
        source (str)      : nodo de origen (nombre normalizado).
        target (str)      : nodo de destino (nombre normalizado).
        weight (str)      : atributo de arista usado como peso ("distance"/"duration").

    Retorna:
        {"path_nodes": [lista de nodos], "path_length": longitud total del camino}.

    Lanza nx.NetworkXNoPath si no existe ninguna ruta entre ambos nodos.
    """
    path_nodes = nx.dijkstra_path(graph, source, target, weight=weight)
    path_length = nx.dijkstra_path_length(graph, source, target, weight=weight)
    return {
        "path_nodes": path_nodes,
        "path_length": path_length
    }
