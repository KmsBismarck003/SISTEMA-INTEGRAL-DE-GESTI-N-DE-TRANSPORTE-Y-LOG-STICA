import React, { useEffect, useState } from 'react';
import { Modal, Input, Button, Alert } from '../../../components/ui';
import { CheckCircle } from 'lucide-react';

interface ConfirmDeliveryModalProps {
  isOpen: boolean;
  submitting: boolean;
  onConfirm: (payload: { arrivedOk: boolean; evidence: string; notes: string }) => void;
  onClose: () => void;
}

export const ConfirmDeliveryModal: React.FC<ConfirmDeliveryModalProps> = ({
  isOpen,
  submitting,
  onConfirm,
  onClose,
}) => {
  const [arrivedOk, setArrivedOk] = useState(true);
  const [deliveryEvidence, setDeliveryEvidence] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setArrivedOk(true);
    setDeliveryEvidence('');
    setDeliveryNotes('');
  }, [isOpen]);

  const handleDeliveryPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setDeliveryEvidence(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({ arrivedOk, evidence: deliveryEvidence, notes: deliveryNotes });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Confirmación de Entrega y Bitácora"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Alert variant="info">
          Por favor confirme que toda la mercancía ha sido entregada y capture la evidencia requerida.
        </Alert>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="arrivedOk"
            checked={arrivedOk}
            onChange={(e) => setArrivedOk(e.target.checked)}
            disabled={submitting}
            className="rounded border-slate-800 bg-slate-900 text-indigo-650 focus:ring-indigo-500"
          />
          <label htmlFor="arrivedOk" className="text-xxs font-bold text-slate-400 uppercase tracking-wider">
            ¿Toda la mercancía llegó en buen estado?
          </label>
        </div>

        <div>
          <label className="block text-xxs font-bold text-slate-400 uppercase tracking-wider mb-2">
            Evidencia de Entrega / Foto de Firma o Recibo (Requerido)
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={handleDeliveryPhotoUpload}
            required
            disabled={submitting}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
          />
          {deliveryEvidence && (
            <div className="mt-2 text-xxs text-emerald-400 flex items-center gap-1">
              <CheckCircle className="h-3.5 w-3.5 shrink-0" />
              <span>Archivo de evidencia cargado</span>
            </div>
          )}
        </div>

        <Input
          label="Comentarios de la Entrega (Nombres, observaciones, etc.)"
          value={deliveryNotes}
          onChange={(e) => setDeliveryNotes(e.target.value)}
          placeholder="Ej: Recibió Ing. Pedro Gómez, todo sellado..."
          disabled={submitting}
        />

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" isLoading={submitting}>
            Confirmar y Registrar Entrega
          </Button>
        </div>
      </form>
    </Modal>
  );
};