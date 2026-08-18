import React, { useState, useEffect } from 'react';
import { Modal, Button, Badge } from '../../ui';
import { maintenanceStatusLabel, maintenanceStatusVariant, maintenanceTypeLabel, maintenanceTypeVariant, vehicleStatusLabel, vehicleStatusVariant } from '../../../utils';
import { Truck, Wrench, Clipboard, ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { MaintenanceRecord, Vehicle } from '../../../types';

interface MaintenanceDetailModalProps {
  isOpen: boolean;
  record: MaintenanceRecord | null;
  vehicles: Vehicle[];
  onClose: () => void;
  onComplete: (id: string, notes?: string) => Promise<void>;
}

const defaultPhotos = {
  TRACTOCAMION: [
    "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&q=80&w=600",
    "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=600",
    "https://images.unsplash.com/photo-1592838064575-70ed626d3a44?auto=format&fit=crop&q=80&w=600"
  ],
  VAN: [
    "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&q=80&w=600",
    "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&q=80&w=600",
    "https://images.unsplash.com/photo-1559136555-9303baea8ebd?auto=format&fit=crop&q=80&w=600"
  ],
  CAMIONETA: [
    "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=600",
    "https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&q=80&w=600",
    "https://images.unsplash.com/photo-1525609004556-c46c7d6cf0a3?auto=format&fit=crop&q=80&w=600"
  ]
};

export const MaintenanceDetailModal: React.FC<MaintenanceDetailModalProps> = ({
  isOpen,
  record,
  vehicles,
  onClose,
  onComplete,
}) => {
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !record) {
      setVehicle(null);
      setNotes('');
      return;
    }
    const foundVehicle = vehicles.find((v) => v.id === record.vehicleId) || null;
    setVehicle(foundVehicle);
    setPhotoIndex(0);
    setNotes(record.notes || '');
  }, [isOpen, record, vehicles]);

  if (!record) return null;

  const handleNextPhoto = () => {
    if (!vehicle) return;
    const photos = vehicle.photos && vehicle.photos.length > 0 ? vehicle.photos : (defaultPhotos[vehicle.type as keyof typeof defaultPhotos] || defaultPhotos.TRACTOCAMION);
    setPhotoIndex((prev) => (prev + 1) % photos.length);
  };

  const handlePrevPhoto = () => {
    if (!vehicle) return;
    const photos = vehicle.photos && vehicle.photos.length > 0 ? vehicle.photos : (defaultPhotos[vehicle.type as keyof typeof defaultPhotos] || defaultPhotos.TRACTOCAMION);
    setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const handleSubmitCompletion = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onComplete(record.id, notes);
      onClose();
    } catch (err) {
      console.error(err);
      alert('Error al completar el mantenimiento.');
    } finally {
      setSubmitting(false);
    }
  };

  const photos = vehicle
    ? (vehicle.photos && vehicle.photos.length > 0 ? vehicle.photos : (defaultPhotos[vehicle.type as keyof typeof defaultPhotos] || defaultPhotos.TRACTOCAMION))
    : [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Detalle de Mantenimiento: ${record.description}`}
      size="lg"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Column: Vehicle & Status */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-450 border-b border-slate-800 pb-1 flex items-center gap-1.5">
            <Truck className="h-4 w-4 text-indigo-400" /> Vehículo Asignado
          </h3>
          
          {vehicle ? (
            <div className="space-y-3">
              {/* Image Carousel */}
              <div className="relative rounded-lg overflow-hidden bg-slate-900 border border-slate-700/50 aspect-video group">
                {photos.length > 0 ? (
                  <>
                    <img
                      src={photos[photoIndex]}
                      alt={`${vehicle.brand} ${vehicle.model}`}
                      className="w-full h-full object-cover transition-all duration-300"
                    />
                    {photos.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={handlePrevPhoto}
                          className="absolute left-2 top-1/2 -translate-y-1/2 p-1 rounded-full bg-slate-950/70 text-slate-200 hover:bg-slate-950 border border-slate-800 transition cursor-pointer"
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextPhoto}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full bg-slate-950/70 text-slate-200 hover:bg-slate-950 border border-slate-800 transition cursor-pointer"
                        >
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex gap-1">
                          {photos.map((_, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setPhotoIndex(i)}
                              className={`w-1.5 h-1.5 rounded-full transition-all cursor-pointer ${
                                photoIndex === i ? 'bg-indigo-400 w-2.5' : 'bg-slate-500'
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-slate-500 p-4">
                    <Truck className="h-10 w-10 text-slate-600 mb-2 animate-pulse" />
                    <span className="text-[10px]">Sin imágenes de la unidad</span>
                  </div>
                )}
              </div>

              {/* Specs Card */}
              <div className="bg-slate-900/50 border border-slate-800/80 rounded-lg p-3 text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-slate-250">{vehicle.brand} {vehicle.model}</span>
                  <Badge variant={vehicleStatusVariant(vehicle.status)}>
                    {vehicleStatusLabel(vehicle.status)}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-xxs text-slate-400">
                  <div>Placa: <span className="font-mono text-indigo-300 font-bold">{vehicle.plate}</span></div>
                  <div>Año: <span className="font-semibold text-slate-300">{vehicle.year}</span></div>
                  <div>Tipo: <span className="font-semibold text-slate-300">{vehicle.type}</span></div>
                  <div>Branch: <span className="font-semibold text-slate-300">{vehicle.branch || 'N/D'}</span></div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500 italic p-3 bg-slate-900/30 rounded border border-slate-850">
              No se pudo obtener información del vehículo asignado.
            </div>
          )}
        </div>

        {/* Right Column: Maintenance Details & Form */}
        <div className="flex flex-col space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-450 border-b border-slate-800 pb-1 flex items-center gap-1.5">
            <Wrench className="h-4 w-4 text-indigo-400" /> Registro de Servicio
          </h3>

          <div className="bg-slate-900/50 border border-slate-800/80 rounded-lg p-4 space-y-3 flex-1 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-slate-500 font-mono">{new Date(record.date).toLocaleDateString()}</span>
              <div className="flex gap-1.5">
                <Badge variant={maintenanceStatusVariant(record.status)}>
                  {maintenanceStatusLabel(record.status)}
                </Badge>
                <Badge variant={maintenanceTypeVariant(record.type)}>
                  {maintenanceTypeLabel(record.type)}
                </Badge>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Descripción del Trabajo</span>
              <p className="font-semibold text-slate-200 text-sm leading-snug">{record.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-slate-850">
              <div>
                <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Taller / Ubicación</span>
                <span className="font-semibold text-slate-300">{record.provider}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Costo</span>
                <span className="font-mono font-bold text-emerald-400 text-sm">${record.cost.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Kilometraje al entrar</span>
                <span className="font-mono text-slate-350">{record.odometerKm.toLocaleString()} km</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Próxima Fecha Límite</span>
                <span className="font-mono text-slate-350">{new Date(record.nextMaintenanceDate).toLocaleDateString()}</span>
              </div>
            </div>

            {/* Observations / Completed Note */}
            {record.status === 'COMPLETED' ? (
              <div className="mt-4 bg-slate-950/45 border border-slate-850 p-3 rounded-lg space-y-1.5">
                <span className="font-bold text-slate-400 text-[9px] uppercase tracking-wider flex items-center gap-1">
                  <Clipboard className="h-3 w-3 text-indigo-400" /> Observaciones del Taller
                </span>
                <p className="text-slate-300 italic font-sans">{record.notes || 'El servicio se completó sin observaciones adicionales.'}</p>
              </div>
            ) : (
              /* Completion Form */
              <form onSubmit={handleSubmitCompletion} className="mt-4 pt-3 border-t border-slate-850 space-y-3">
                <div className="space-y-1.5">
                  <label htmlFor="notes" className="font-bold text-slate-400 text-[9px] uppercase tracking-wider block">
                    Registrar Observaciones / Notas del Servicio
                  </label>
                  <textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Escriba aquí las observaciones finales, piezas cambiadas o notas de seguimiento de la unidad..."
                    className="w-full min-h-[70px] max-h-[120px] rounded p-2 text-xs bg-[var(--bg-page)] border border-[var(--border-base)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] font-sans"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="submit"
                    variant="success"
                    size="sm"
                    className="w-full flex justify-center items-center gap-1.5 py-2 font-semibold text-xs"
                    disabled={submitting}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {submitting ? 'Completando...' : 'Finalizar y Liberar Unidad'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
