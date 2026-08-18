import React from 'react';
import { Modal, Button, Badge } from '../../ui';
import type { Delivery, TimelineEvent } from '../../../types';

interface TimelineModalProps {
  delivery: Delivery | null;
  events: TimelineEvent[];
  loading: boolean;
  onClose: () => void;
}

export const TimelineModal: React.FC<TimelineModalProps> = ({
  delivery,
  events,
  loading,
  onClose,
}) => (
  <Modal
    isOpen={delivery !== null}
    onClose={onClose}
    title={`Historial de Cambios - ${delivery?.deliveryCode}`}
  >
    <div className="space-y-4 max-h-[450px] overflow-y-auto pr-1">
      {loading ? (
        <div className="flex justify-center py-8">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-650 border-t-transparent"></div>
        </div>
      ) : events.length === 0 ? (
        <p className="text-center text-slate-500 text-xs py-4">No hay eventos registrados para este despacho.</p>
      ) : (
        events.map((ev, index) => (
          <div key={index} className="relative border-l border-slate-800/60 pl-4 pb-4 last:pb-0">
            <div className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-indigo-500"></div>
            <div className="flex items-center justify-between gap-2">
              <Badge variant="info">{ev.action}</Badge>
              <span className="text-[10px] text-slate-500 font-mono">
                {new Date(ev.timestamp).toLocaleString()}
              </span>
            </div>
            <p className="text-xs text-slate-200 mt-1.5">{ev.changeDetails}</p>
            <p className="text-[10px] text-slate-500 mt-1">Usuario: {ev.username}</p>
          </div>
        ))
      )}

      <div className="flex justify-end pt-2">
        <Button variant="secondary" onClick={onClose}>
          Cerrar
        </Button>
      </div>
    </div>
  </Modal>
);