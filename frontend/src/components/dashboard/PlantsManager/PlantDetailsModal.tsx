import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Button } from '../../ui';
import { UserCheck, Truck, ArrowRightLeft, UserMinus, RefreshCw } from 'lucide-react';
import type { Plant, Operator, Vehicle, OperatorPayload, VehiclePayload } from '../../../types';
import { fetchOperators, updateOperator } from '../../../services/operators.service';
import { fetchVehicles, updateVehicle } from '../../../services/vehicles.service';

// Normaliza el nombre de sucursal/planta para una comparación robusta:
// los datos de semilla usan la ciudad ("CDMX", "Hub Central Monterrey"),
// mientras que los formularios guardan el nombre completo ("Planta CDMX").
const normalizeBranch = (value: string | null | undefined): string =>
  (value || '')
    .toLowerCase()
    .replace(/^planta\s+/, '')
    .replace(/^hub central\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();

// Un recurso (chofer/unidad) pertenece a la planta si su sucursal coincide con
// el nombre, la ciudad o el código de la planta (ignorando prefijos y mayúsculas).
const belongsToPlant = (branch: string | null | undefined, target: Plant): boolean => {
  if (!branch) return false;
  const branchKey = normalizeBranch(branch);
  return (
    branchKey === normalizeBranch(target.name) ||
    branchKey === normalizeBranch(target.city) ||
    branchKey === normalizeBranch(target.code)
  );
};

interface PlantDetailsModalProps {
  isOpen: boolean;
  plant: Plant | null;
  allPlants: Plant[];
  onClose: () => void;
  onRefreshParent?: () => void;
}

export const PlantDetailsModal: React.FC<PlantDetailsModalProps> = ({
  isOpen,
  plant,
  allPlants,
  onClose,
  onRefreshParent,
}) => {
  const [operators, setOperators] = useState<Operator[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const loadResources = useCallback(async () => {
    if (!plant) return;
    setLoading(true);
    try {
      const [ops, vehs] = await Promise.all([fetchOperators(), fetchVehicles()]);
      setOperators(ops.filter((o) => belongsToPlant(o.branch, plant)));
      setVehicles(vehs.filter((v) => belongsToPlant(v.branch, plant)));
    } catch (err) {
      console.error('Error loading plant resources:', err);
    } finally {
      setLoading(false);
    }
  }, [plant]);

  useEffect(() => {
    if (isOpen && plant) {
      loadResources();
    }
  }, [isOpen, plant, loadResources]);

  const handleRemoveOperator = async (op: Operator) => {
    setActionLoadingId(op.id);
    try {
      const payload: OperatorPayload = {
        name: op.name,
        documentId: op.documentId,
        licenseNumber: op.licenseNumber,
        licenseType: op.licenseType || '',
        licenseIssue: op.licenseIssue || '',
        licenseExpiry: op.licenseExpiry,
        phone: op.phone,
        email: op.email,
        status: op.status,
        active: op.active ?? true,
        branch: '', // Unassign branch
      };
      await updateOperator(op.id, payload);
      await loadResources();
      if (onRefreshParent) onRefreshParent();
    } catch (err) {
      console.error(err);
      alert('Error al desvincular el chofer de la planta.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleTransferOperator = async (op: Operator, targetBranch: string) => {
    if (!targetBranch) return;
    setActionLoadingId(op.id);
    try {
      const payload: OperatorPayload = {
        name: op.name,
        documentId: op.documentId,
        licenseNumber: op.licenseNumber,
        licenseType: op.licenseType || '',
        licenseIssue: op.licenseIssue || '',
        licenseExpiry: op.licenseExpiry,
        phone: op.phone,
        email: op.email,
        status: op.status,
        active: op.active ?? true,
        branch: targetBranch,
      };
      await updateOperator(op.id, payload);
      await loadResources();
      if (onRefreshParent) onRefreshParent();
    } catch (err) {
      console.error(err);
      alert('Error al transferir el chofer de planta.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRemoveVehicle = async (veh: Vehicle) => {
    setActionLoadingId(veh.id);
    try {
      const payload: VehiclePayload = {
        plate: veh.plate,
        brand: veh.brand,
        model: veh.model,
        year: veh.year,
        type: veh.type,
        capacityKg: veh.capacityKg,
        odometerKm: veh.odometerKm,
        fuelType: veh.fuelType,
        status: veh.status,
        active: veh.active ?? true,
        branch: '', // Unassign branch
        photos: veh.photos,
      };
      await updateVehicle(veh.id, payload);
      await loadResources();
      if (onRefreshParent) onRefreshParent();
    } catch (err) {
      console.error(err);
      alert('Error al desvincular la unidad de la planta.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleTransferVehicle = async (veh: Vehicle, targetBranch: string) => {
    if (!targetBranch) return;
    setActionLoadingId(veh.id);
    try {
      const payload: VehiclePayload = {
        plate: veh.plate,
        brand: veh.brand,
        model: veh.model,
        year: veh.year,
        type: veh.type,
        capacityKg: veh.capacityKg,
        odometerKm: veh.odometerKm,
        fuelType: veh.fuelType,
        status: veh.status,
        active: veh.active ?? true,
        branch: targetBranch,
        photos: veh.photos,
      };
      await updateVehicle(veh.id, payload);
      await loadResources();
      if (onRefreshParent) onRefreshParent();
    } catch (err) {
      console.error(err);
      alert('Error al transferir la unidad de planta.');
    } finally {
      setActionLoadingId(null);
    }
  };

  if (!plant) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Detalles e Inventario de Planta: ${plant.name}`}
      size="xl"
    >
      <div className="space-y-8">
        {/* Plant Summary Info */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          <div>
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Código</span>
            <p className="text-sm font-mono font-bold text-emerald-400 mt-0.5">{plant.code}</p>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Ubicación</span>
            <p className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">{plant.city}, {plant.state}</p>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Dirección</span>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate" title={plant.address}>{plant.address}</p>
          </div>
          <div className="flex items-center justify-end">
            <Button variant="outline" size="sm" onClick={loadResources} disabled={loading} title="Actualizar datos">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {/* Resources Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Operators Column */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-indigo-400" />
                <h4 className="font-bold text-[var(--text-primary)] text-xs uppercase tracking-wider">
                  Choferes / Personal ({operators.length})
                </h4>
              </div>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs text-[var(--text-muted)]">Cargando operadores...</div>
            ) : operators.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-subtle)] rounded">
                No hay choferes asignados a esta planta.
              </div>
            ) : (
              <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                {operators.map((op) => (
                  <div key={op.id} className="p-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] hover:border-[var(--border-base)] transition-all flex flex-col gap-2 shadow-sm">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-semibold text-xs text-[var(--text-primary)]">{op.name}</div>
                        <div className="text-[10px] text-[var(--text-muted)] font-mono mt-0.5">Lic: {op.licenseNumber} ({op.licenseType})</div>
                      </div>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                        op.status === 'AVAILABLE' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        op.status === 'EN_RUTA' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                        'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        {op.status === 'AVAILABLE' ? 'DISPONIBLE' : op.status === 'EN_RUTA' ? 'EN RUTA' : 'INACTIVO'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)]/50 pt-2 mt-1">
                      {/* Transfer dropdown */}
                      <div className="flex items-center gap-1.5 flex-1 max-w-[170px]">
                        <ArrowRightLeft className="h-3 w-3 text-[var(--text-muted)]" />
                        <select
                          className="bg-[var(--bg-elevated)] text-[10px] rounded border border-[var(--border-subtle)] p-1 text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)] w-full"
                          defaultValue=""
                          disabled={actionLoadingId === op.id}
                          onChange={(e) => handleTransferOperator(op, e.target.value)}
                        >
                          <option value="" disabled>Transferir a...</option>
                          {allPlants.filter(p => p.id !== plant.id).map(p => (
                            <option key={p.id} value={p.name}>{p.name}</option>
                          ))}
                        </select>
                      </div>

                      {/* Remove button */}
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleRemoveOperator(op)}
                        disabled={actionLoadingId === op.id}
                        className="py-1 px-2.5 text-[10px] h-6"
                      >
                        <UserMinus className="h-3 w-3 mr-1" />
                        Quitar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Vehicles Column */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-emerald-400" />
                <h4 className="font-bold text-[var(--text-primary)] text-xs uppercase tracking-wider">
                  Unidades / Vehículos ({vehicles.length})
                </h4>
              </div>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs text-[var(--text-muted)]">Cargando vehículos...</div>
            ) : vehicles.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-subtle)] rounded">
                No hay unidades asignadas a esta planta.
              </div>
            ) : (
              <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                {vehicles.map((veh) => (
                  <div key={veh.id} className="p-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] hover:border-[var(--border-base)] transition-all flex flex-col gap-2 shadow-sm">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-semibold text-xs text-[var(--text-primary)] font-mono">{veh.plate}</div>
                        <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{veh.brand} {veh.model} ({veh.year})</div>
                      </div>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                        veh.status === 'AVAILABLE' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        veh.status === 'MAINTENANCE' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                        'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}>
                        {veh.status === 'AVAILABLE' ? 'DISPONIBLE' : veh.status === 'MAINTENANCE' ? 'TALLER' : 'OCUPADO'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)]/50 pt-2 mt-1">
                      {/* Transfer dropdown */}
                      <div className="flex items-center gap-1.5 flex-1 max-w-[170px]">
                        <ArrowRightLeft className="h-3 w-3 text-[var(--text-muted)]" />
                        <select
                          className="bg-[var(--bg-elevated)] text-[10px] rounded border border-[var(--border-subtle)] p-1 text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)] w-full"
                          defaultValue=""
                          disabled={actionLoadingId === veh.id}
                          onChange={(e) => handleTransferVehicle(veh, e.target.value)}
                        >
                          <option value="" disabled>Transferir a...</option>
                          {allPlants.filter(p => p.id !== plant.id).map(p => (
                            <option key={p.id} value={p.name}>{p.name}</option>
                          ))}
                        </select>
                      </div>

                      {/* Remove button */}
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleRemoveVehicle(veh)}
                        disabled={actionLoadingId === veh.id}
                        className="py-1 px-2.5 text-[10px] h-6"
                      >
                        <UserMinus className="h-3 w-3 mr-1" />
                        Quitar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
