import React, { useEffect, useState } from 'react';
import { Modal, Input, Button, Alert } from '../../ui';

interface RejectFuelModalProps {
  isOpen: boolean;
  submitting: boolean;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}

export const RejectFuelModal: React.FC<RejectFuelModalProps> = ({
  isOpen,
  submitting,
  onConfirm,
  onClose,
}) => {
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    if (isOpen) setRejectionReason('');
  }, [isOpen]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Rechazar Recarga de Combustible"
    >
      <div className="space-y-4">
        <Alert variant="error">
          Indique el motivo por el cual está rechazando esta recarga. El chofer podrá ver esta nota en su historial.
        </Alert>

        <Input
          label="Motivo del Rechazo"
          value={rejectionReason}
          onChange={(e) => setRejectionReason(e.target.value)}
          placeholder="Ej. La foto no coincide con el monto o ticket duplicado..."
          required
          disabled={submitting}
        />

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={() => onConfirm(rejectionReason)} isLoading={submitting}>
            Rechazar Recarga
          </Button>
        </div>
      </div>
    </Modal>
  );
};