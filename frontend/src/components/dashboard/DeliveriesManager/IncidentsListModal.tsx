import React from 'react';
import { Modal, Button, Badge } from '../../ui';
import { AlertTriangle } from 'lucide-react';
import { isValidImageSrc } from '../../../utils';
import type { Delivery } from '../../../types';

interface IncidentsListModalProps {
  delivery: Delivery | null;
  onClose: () => void;
  onOpenPhoto: (url: string) => void;
}

export const IncidentsListModal: React.FC<IncidentsListModalProps> = ({
  delivery,
  onClose,
  onOpenPhoto,
}) => (
  <Modal
    isOpen={delivery !== null}
    onClose={onClose}
    title={`Historial de Incidencias - ${delivery?.deliveryCode}`}
  >
    <div className="space-y-4 max-h-[450px] overflow-y-auto pr-1">
      {delivery?.incidents && delivery.incidents.length > 0 ? (
        delivery.incidents.map((inc, index) => (
          <div key={index} className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Badge variant="warning">{inc.type || 'Incidencia'}</Badge>
              <span className="text-[10px] text-slate-500 font-mono">
                {new Date(inc.time).toLocaleString()}
              </span>
            </div>

            <p className="text-xs text-slate-200">{inc.description}</p>

            {inc.vehicleDamage && (
              <div className="border-t border-slate-800/50 pt-2.5 space-y-2">
                <span className="text-[10px] text-rose-450 font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  DAÑO REPORTADO AL VEHÍCULO
                </span>
                <p className="text-xxs text-slate-300">{inc.damageDescription}</p>
                {inc.damagePhoto && isValidImageSrc(inc.damagePhoto) && (
                  <img
                    src={inc.damagePhoto}
                    alt="Evidencia daño"
                    className="max-w-full max-h-[180px] rounded-lg border border-slate-800 object-contain mx-auto cursor-pointer mt-1"
                    onClick={() => onOpenPhoto(inc.damagePhoto || '')}
                    title="Click para ampliar"
                  />
                )}
              </div>
            )}
          </div>
        ))
      ) : (
        <p className="text-center text-slate-500 text-xs py-4">No hay incidencias registradas.</p>
      )}

      <div className="flex justify-end pt-2">
        <Button variant="secondary" onClick={onClose}>
          Cerrar
        </Button>
      </div>
    </div>
  </Modal>
);