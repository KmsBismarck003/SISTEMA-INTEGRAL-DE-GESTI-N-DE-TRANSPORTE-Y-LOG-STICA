import React, { useEffect, useState } from 'react';
import { Modal, Input, Button, Alert } from '../../../components/ui';
import { CheckCircle } from 'lucide-react';

interface IncidentReportModalProps {
  isOpen: boolean;
  submitting: boolean;
  onConfirm: (payload: {
    type: string;
    description: string;
    vehicleDamage: boolean;
    damageDescription: string;
    damagePhoto: string;
    targetStatus: string;
  }) => void;
  onClose: () => void;
}

export const IncidentReportModal: React.FC<IncidentReportModalProps> = ({
  isOpen,
  submitting,
  onConfirm,
  onClose,
}) => {
  const [incidentType, setIncidentType] = useState('Tránsito');
  const [targetStatus, setTargetStatus] = useState('EN_RUTA');
  const [incidentText, setIncidentText] = useState('');
  const [vehicleDamage, setVehicleDamage] = useState(false);
  const [damageDescription, setDamageDescription] = useState('');
  const [damagePhoto, setDamagePhoto] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setIncidentType('Tránsito');
    setTargetStatus('EN_RUTA');
    setIncidentText('');
    setVehicleDamage(false);
    setDamageDescription('');
    setDamagePhoto('');
  }, [isOpen]);

  const handleDamagePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setDamagePhoto(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = () => {
    onConfirm({
      type: incidentType,
      description: incidentText,
      vehicleDamage,
      damageDescription: vehicleDamage ? damageDescription : '',
      damagePhoto: vehicleDamage ? damagePhoto : '',
      targetStatus,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Reportar Incidencia en Ruta"
    >
      <div className="space-y-4">
        <Alert variant="warning">
          Registra cualquier problema en el trayecto. Esto se notificará de inmediato al supervisor en el panel de control.
        </Alert>

        <div>
          <label className="block text-xxs font-bold text-slate-400 uppercase tracking-wider mb-2">
            Tipo de Incidencia / Problema
          </label>
          <select
            value={incidentType}
            onChange={(e) => setIncidentType(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
            disabled={submitting}
          >
            <option value="Tránsito">Tránsito / Congestionamiento vial</option>
            <option value="Accidente">Accidente de tránsito</option>
            <option value="Falla Mecánica">Falla mecánica / Vehículo averiado</option>
            <option value="Dirección Incorrecta">Dirección incorrecta o inubicable</option>
            <option value="Cliente Ausente">Cliente ausente / Establecimiento cerrado</option>
            <option value="Condiciones Climáticas">Condiciones climáticas adversas</option>
            <option value="Otro Motivo">Otro motivo (especificar abajo)</option>
          </select>
        </div>

        <div>
          <label className="block text-xxs font-bold text-slate-400 uppercase tracking-wider mb-2">
            Estado de la Entrega resultante
          </label>
          <select
            value={targetStatus}
            onChange={(e) => setTargetStatus(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
            disabled={submitting}
          >
            <option value="EN_RUTA">Mantener En Camino (Retrasado)</option>
            <option value="REBOTADO">Devolver a Sucursal (Rebotado / Cliente Ausente)</option>
            <option value="CANCELADO">Cancelar Entrega (Siniestro / Accidente)</option>
          </select>
        </div>

        <Input
          label="Descripción y Detalles de la Incidencia"
          value={incidentText}
          onChange={(e) => setIncidentText(e.target.value)}
          placeholder="Describa el problema aquí..."
          required
          disabled={submitting}
        />

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="vehicleDamage"
            checked={vehicleDamage}
            onChange={(e) => setVehicleDamage(e.target.checked)}
            disabled={submitting}
            className="rounded border-slate-800 bg-slate-900 text-indigo-650 focus:ring-indigo-500"
          />
          <label htmlFor="vehicleDamage" className="text-xxs font-bold text-slate-400 uppercase tracking-wider">
            ¿Hubo daños al vehículo?
          </label>
        </div>

        {vehicleDamage && (
          <div className="space-y-4 border-t border-slate-800/80 pt-3">
            <Input
              label="Detalles de los daños del vehículo"
              value={damageDescription}
              onChange={(e) => setDamageDescription(e.target.value)}
              placeholder="Describa los daños sufridos por la unidad..."
              required
              disabled={submitting}
            />

            <div>
              <label className="block text-xxs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Foto de la Evidencia del Daño
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleDamagePhotoUpload}
                required
                disabled={submitting}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              />
              {damagePhoto && (
                <div className="mt-2 text-xxs text-emerald-400 flex items-center gap-1">
                  <CheckCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>Foto cargada</span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={handleSubmit} isLoading={submitting}>
            Registrar Incidencia
          </Button>
        </div>
      </div>
    </Modal>
  );
};