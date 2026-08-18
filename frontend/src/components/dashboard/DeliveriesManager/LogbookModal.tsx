import React from 'react';
import { Modal, Button, Badge } from '../../ui';
import { isValidImageSrc } from '../../../utils';
import type { Delivery } from '../../../types';

interface LogbookModalProps {
  delivery: Delivery | null;
  getOperatorName: (id: string) => string;
  onClose: () => void;
  onOpenPhoto: (url: string) => void;
}

export const LogbookModal: React.FC<LogbookModalProps> = ({
  delivery,
  getOperatorName,
  onClose,
  onOpenPhoto,
}) => (
  <Modal
    isOpen={delivery !== null}
    onClose={onClose}
    title={`Bitácora de Entrega - ${delivery?.deliveryCode}`}
  >
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <span className="block text-[10px] text-slate-500 uppercase font-mono">Estado de Recepción</span>
          <Badge variant={delivery?.arrivedOk ? 'success' : 'danger'}>
            {delivery?.arrivedOk ? 'Recibido Conforme' : 'Recibido con Daños/Faltantes'}
          </Badge>
        </div>
        <div>
          <span className="block text-[10px] text-slate-500 uppercase font-mono">Operador</span>
          <span className="text-slate-100 font-semibold text-xs">
            {delivery && getOperatorName(delivery.operatorId)}
          </span>
        </div>
      </div>

      <div>
        <span className="block text-[10px] text-slate-500 uppercase font-mono">Notas del Conductor</span>
        <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800 text-xs text-slate-200 mt-1">
          {delivery?.deliveryNotes || 'Sin comentarios adicionales.'}
        </div>
      </div>

      {delivery?.deliveryEvidence && isValidImageSrc(delivery.deliveryEvidence) ? (
        <div>
          <span className="block text-[10px] text-slate-500 uppercase font-mono mb-2">Evidencia de Entrega</span>
          <img
            src={delivery.deliveryEvidence}
            alt="Evidencia"
            className="max-w-full max-h-[300px] rounded-lg border border-slate-800 object-contain mx-auto cursor-pointer"
            onClick={() => onOpenPhoto(delivery.deliveryEvidence || '')}
            title="Click para ampliar"
          />
        </div>
      ) : delivery?.deliveryEvidence ? (
        <div>
          <span className="block text-[10px] text-slate-500 uppercase font-mono mb-2">Evidencia de Entrega</span>
          <div className="text-center text-xxs text-slate-500 border border-dashed border-slate-700 rounded-lg py-6">
            No hay una imagen de evidencia válida disponible.
          </div>
        </div>
      ) : null}

      <div className="flex justify-end pt-2">
        <Button variant="secondary" onClick={onClose}>
          Cerrar
        </Button>
      </div>
    </div>
  </Modal>
);