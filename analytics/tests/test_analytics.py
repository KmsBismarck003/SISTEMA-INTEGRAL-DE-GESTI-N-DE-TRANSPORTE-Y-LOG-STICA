"""Tests for the SIG-LOG Analytics service (ETL pipeline and ML honesty rules).

Run from the analytics/ directory:
    python -m pytest tests -v
"""
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from db.mongodb import get_dw_db


def test_dw_exists_and_is_populated():
    """The DW database must exist with all dimensional collections populated."""
    dw = get_dw_db()
    assert "DIM_VEHICULO" in dw.list_collection_names()
    assert "FACT_ENTREGA" in dw.list_collection_names()
    assert "FACT_COMBUSTIBLE" in dw.list_collection_names()
    assert "FACT_MANTENIMIENTO" in dw.list_collection_names()
    assert dw["DIM_VEHICULO"].count_documents({}) >= 10
    assert dw["FACT_ENTREGA"].count_documents({}) >= 100


def test_dim_vehiculo_field_names():
    """The DW vehicle dimension uses the conventions consumed by the models."""
    v = get_dw_db()["DIM_VEHICULO"].find_one({}, {"_id": 0})
    assert v is not None
    for field in ["id", "placa", "marca", "modelo", "tipo", "capacity_kg",
                  "odometer_km", "estado", "activo"]:
        assert field in v, f"missing field {field}"


def test_fact_field_names():
    """Facts expose the exact fields consumed by the ML models."""
    dw = get_dw_db()
    fuel = dw["FACT_COMBUSTIBLE"].find_one({}, {"_id": 0})
    assert fuel is not None
    for field in ["vehicle_id", "fuel_efficiency", "odometer_km", "cost"]:
        assert field in fuel, f"missing FACT_COMBUSTIBLE.{field}"

    maint = dw["FACT_MANTENIMIENTO"].find_one({}, {"_id": 0})
    assert maint is not None
    for field in ["vehicle_id", "cost", "odometer_km", "vehicle_age_years"]:
        assert field in maint, f"missing FACT_MANTENIMIENTO.{field}"

    entrega = dw["FACT_ENTREGA"].find_one({}, {"_id": 0})
    assert entrega is not None
    for field in ["distance_km", "estimated_duration_min", "scheduled_hour",
                  "delay_min", "day_of_week", "month"]:
        assert field in entrega, f"missing FACT_ENTREGA.{field}"


def test_fuel_facts_are_real_efficiencies():
    """fuel_efficiency in the DW must be within plausible physical bounds
    (i.e. real computed data, not an invented default like 5.0 everywhere)."""
    dw = get_dw_db()
    efficiencies = [f["fuel_efficiency"] for f in dw["FACT_COMBUSTIBLE"].find(
        {}, {"fuel_efficiency": 1, "_id": 0})]
    assert efficiencies
    unique = set(efficiencies)
    assert len(unique) > 10, "fuel efficiency is not varied: data appears fabricated"
    for eff in efficiencies:
        assert 1.0 <= float(eff) <= 20.0, f"implausible fuel efficiency {eff}"


def test_maintenance_predictor_honesty():
    """With a populated DW the maintenance predictor must train on real data
    and never return fabricated metrics."""
    from models.maintenance_predictor import run_maintenance_prediction
    result = run_maintenance_prediction()
    assert result["model_trained"] is True
    assert result["dataset_size"] >= 6
    assert result["r2_score"] is not None
    assert result["mae"] is not None
    assert len(result["predictions"]) >= 1


def test_delay_model_status_reporting():
    """The delay model must report honest status (trained or not) with metrics."""
    from models.delay_predictor import get_model_status, train_delay_model
    status = get_model_status()
    assert "trained" in status
    if status["trained"]:
        assert "metadata" in status
        metrics = status["metadata"].get("metrics", {})
        for key in ["mae", "rmse", "r2"]:
            assert key in metrics, f"missing metric {key}"
    else:
        assert "reason" in status


def test_diagnostics_sin_datos_handling():
    """Vehicles without fuel records are reported honestly as SIN_DATOS, never
    assigned an invented efficiency."""
    from models.fuel_diagnostic import run_fleet_diagnostics
    result = run_fleet_diagnostics()
    assert "stats" in result
    assert result["stats"]["total_vehicles"] >= 1
    for v in result["vehicles"]:
        if v["fuelEfficiency"] is None:
            assert v["riskLevel"] == "SIN_DATOS", "vehicle without data must be SIN_DATOS"


def test_operational_reports_new_indicators():
    """The operational reports expose service-type demand, delay-cause ranking
    and fuel-cost-by-route using real DW data (not simulated values)."""
    from models.operational_reports import run_operational_reports
    result = run_operational_reports({})

    assert "service_type_demand" in result
    assert len(result["service_type_demand"]) >= 1
    assert all("count" in item for item in result["service_type_demand"])

    assert "delay_causes_ranking" in result
    assert len(result["delay_causes_ranking"]) >= 1
    assert all("causa" in item and "count" in item for item in result["delay_causes_ranking"])

    assert "fuel_cost_by_route" in result
    assert len(result["fuel_cost_by_route"]) >= 1
    assert all("name" in item and "cost" in item for item in result["fuel_cost_by_route"])


def test_routes_kmeans_produces_groups():
    """Route clustering runs on real DW facts and returns interpretable clusters."""
    from models.routes_kmeans import run_routes_kmeans
    result = run_routes_kmeans(n_clusters=3)
    assert "points" in result and "centroids" in result and "cluster_labels" in result
    assert len(result["points"]) >= 3
    assert len(result["cluster_labels"]) == 3
    for p in result["points"]:
        assert "name" in p and "cluster" in p and "avgDelayMin" in p