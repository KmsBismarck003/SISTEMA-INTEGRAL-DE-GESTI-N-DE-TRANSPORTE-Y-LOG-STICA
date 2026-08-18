import React, { useEffect, useState } from 'react';
import { Modal, Input, Button, Alert } from '../../ui';

interface IncidentReportModalProps {
  isOpen: boolean;
  submitting: boolean;
  onConfirm: (incidentText: string) => void;
  onClose: () => void;
}

export const IncidentReportModal: React.FC<IncidentReportModalProps> = ({
  isOpen,
  submitting,
  onConfirm,
  onClose,
}) => {
  const [incidentText, setIncidentText] = useState('');

  useEffect(() => {
    if (isOpen) setIncidentText('');
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Registrar Incidencia de Tránsito">
      <div className="space-y-4">
        <Alert variant="warning">
          Por favor, detalle el suceso o la razón de la alerta de retraso / cancelación de entrega. Esto quedará guardado en el historial de incidentes de la ruta.
        </Alert>

        <Input
          label="Comentario o Suceso en Ruta"
          value={incidentText}
          onChange={(e) => setIncidentText(e.target.value)}
          placeholder="Ej. Congestión de tráfico masiva en caseta de cobro..."
          required
          disabled={submitting}
        />

        <div className="flex justify-end gap-3 pt-3">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={() => onConfirm(incidentText)} isLoading={submitting}>
            Guardar Incidencia
          </Button>
        </div>
      </div>
    </Modal>
  );
};