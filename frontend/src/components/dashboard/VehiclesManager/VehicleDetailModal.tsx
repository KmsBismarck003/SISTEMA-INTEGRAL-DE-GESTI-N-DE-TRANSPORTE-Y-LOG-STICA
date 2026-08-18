import React, { useEffect, useState } from 'react';
import { Modal, TabButton, Table, THead, TBody, TR, TH, TD, Badge, EmptyState, Spinner } from '../../ui';
import { vehicleStatusLabel, vehicleStatusVariant, maintenanceStatusLabel, maintenanceStatusVariant, maintenanceTypeLabel, maintenanceTypeVariant, deliveryStatusLabel, deliveryStatusVariant } from '../../../utils';
import { Truck, Calendar, Wrench, Shield, Clipboard, ArrowLeft, ArrowRight } from 'lucide-react';
import { fetchMaintenanceByVehicle } from '../../../services/maintenance.service';
import { fetchDeliveries } from '../../../services/deliveries.service';
import { fetchOperators } from '../../../services/operators.service';
import { fetchClients } from '../../../services/clients.service';
import { fetchRoutes } from '../../../services/routes.service';
import type { Vehicle, MaintenanceRecord, Delivery } from '../../../types';

interface VehicleDetailModalProps {
  isOpen: boolean;
  vehicle: Vehicle | null;
  onClose: () => void;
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

export const VehicleDetailModal: React.FC<VehicleDetailModalProps> = ({
  isOpen,
  vehicle,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'trips' | 'maintenance'>('trips');
  const [loading, setLoading] = useState(false);
  const [maintenanceHistory, setMaintenanceHistory] = useState<MaintenanceRecord[]>([]);
  const [tripHistory, setTripHistory] = useState<Delivery[]>([]);
  
  // Lookups for travel history
  const [operatorsMap, setOperatorsMap] = useState<Record<string, string>>({});
  const [clientsMap, setClientsMap] = useState<Record<string, string>>({});
  const [routesMap, setRoutesMap] = useState<Record<string, string>>({});

  // Image Carousel state
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    if (!isOpen || !vehicle) return;

    setPhotoIndex(0);
    setLoading(true);
    
    const loadDetails = async () => {
      try {
        const [maintData, deliveriesData, operators, clients, routes] = await Promise.all([
          fetchMaintenanceByVehicle(vehicle.id),
          fetchDeliveries(),
          fetchOperators(),
          fetchClients(),
          fetchRoutes()
        ]);

        // Filter deliveries for this vehicle
        const filteredTrips = deliveriesData.filter((d) => d.vehicleId === vehicle.id);
        
        // Sort histories newest first
        setMaintenanceHistory(maintData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        setTripHistory(filteredTrips.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));

        // Build mapping objects
        const opLookup: Record<string, string> = {};
        operators.forEach(o => { opLookup[o.id] = o.name; });
        setOperatorsMap(opLookup);

        const cliLookup: Record<string, string> = {};
        clients.forEach(c => { cliLookup[c.id] = c.name; });
        setClientsMap(cliLookup);

        const rteLookup: Record<string, string> = {};
        routes.forEach(r => { rteLookup[r.id] = r.name; });
        setRoutesMap(rteLookup);

      } catch (err) {
        console.error("Error loading vehicle details info:", err);
      } finally {
        setLoading(false);
      }
    };

    loadDetails();
  }, [isOpen, vehicle]);

  if (!vehicle) return null;

  const photos = vehicle.photos && vehicle.photos.length > 0
    ? vehicle.photos
    : (defaultPhotos[vehicle.type as keyof typeof defaultPhotos] || defaultPhotos.TRACTOCAMION);

  const handleNextPhoto = () => {
    setPhotoIndex((prev) => (prev + 1) % photos.length);
  };

  const handlePrevPhoto = () => {
    setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Detalles de Unidad: ${vehicle.brand} ${vehicle.model}`} size="xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[550px]">
        {/* Left Column: Carousel & Specs */}
        <div className="lg:col-span-5 space-y-8">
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
                      onClick={handlePrevPhoto}
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-slate-950/70 text-slate-200 hover:bg-slate-950 hover:text-white border border-slate-800 transition cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      onClick={handleNextPhoto}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-slate-950/70 text-slate-200 hover:bg-slate-950 hover:text-white border border-slate-800 transition cursor-pointer"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
                      {photos.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setPhotoIndex(i)}
                          className={`w-2 h-2 rounded-full transition-all cursor-pointer ${
                            photoIndex === i ? 'bg-indigo-400 w-3' : 'bg-slate-500'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-500 p-4">
                <Truck className="h-12 w-12 text-slate-600 mb-2 animate-pulse" />
                <span className="text-xs">Sin imágenes de la unidad</span>
              </div>
            )}
          </div>

          {/* Vehicle Tech Sheet */}
          <div className="bg-slate-900/50 border border-slate-800/80 rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-200 border-b border-slate-800 pb-1.5 flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-indigo-400" /> Ficha Técnica
            </h3>
            
            <div className="grid grid-cols-2 gap-y-2.5 gap-x-2 text-xs">
              <div>
                <span className="text-slate-500 block">Patente / Placa</span>
                <span className="font-mono text-slate-200 font-bold bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800 inline-block mt-0.5">{vehicle.plate}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Estado</span>
                <span className="inline-block mt-1">
                  <Badge variant={vehicleStatusVariant(vehicle.status)}>
                    {vehicleStatusLabel(vehicle.status)}
                  </Badge>
                </span>
              </div>
              <div>
                <span className="text-slate-500">Tipo de Vehículo</span>
                <p className="font-semibold text-slate-350">{vehicle.type}</p>
              </div>
              <div>
                <span className="text-slate-500">Año de Fabricación</span>
                <p className="font-semibold text-slate-350">{vehicle.year}</p>
              </div>
              <div>
                <span className="text-slate-500">Capacidad Máxima</span>
                <p className="font-semibold text-slate-350">{(vehicle.capacityKg / 1000).toFixed(1)} toneladas ({vehicle.capacityKg.toLocaleString()} kg)</p>
              </div>
              <div>
                <span className="text-slate-500">Combustible</span>
                <p className="font-semibold text-slate-350">{vehicle.fuelType}</p>
              </div>
              <div>
                <span className="text-slate-500">Kilometraje Actual</span>
                <p className="font-mono font-bold text-indigo-300">{vehicle.odometerKm.toLocaleString()} km</p>
              </div>
              <div>
                <span className="text-slate-500">Sucursal / Centro</span>
                <p className="font-semibold text-slate-350">{vehicle.branch || 'N/D'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Dynamic Tabs (Trips vs Maintenance) */}
        <div className="lg:col-span-7 flex flex-col">
          {/* Tab Selection */}
          <div className="flex border-b border-slate-800 mb-4 gap-2">
            <TabButton
              active={activeTab === 'trips'}
              onClick={() => setActiveTab('trips')}
            >
              <Calendar className="h-3.5 w-3.5 mr-1.5 inline" />
              Historial de Viajes ({tripHistory.length})
            </TabButton>
            <TabButton
              active={activeTab === 'maintenance'}
              onClick={() => setActiveTab('maintenance')}
            >
              <Wrench className="h-3.5 w-3.5 mr-1.5 inline" />
              Historial de Mantenimientos ({maintenanceHistory.length})
            </TabButton>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[420px] pr-1 space-y-4">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 gap-2">
                <Spinner size="md" />
                <span className="text-xs text-slate-400 font-medium">Obteniendo historial operativo...</span>
              </div>
            ) : activeTab === 'trips' ? (
              /* Trips tab content */
              tripHistory.length === 0 ? (
                <EmptyState variant="block" message="Esta unidad no tiene viajes registrados." />
              ) : (
                <Table>
                  <THead>
                    <TR>
                      <TH>Destino / Código</TH>
                      <TH>Operador</TH>
                      <TH>Fecha / Horario</TH>
                      <TH className="text-center">Estado</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {tripHistory.map((trip) => (
                      <TR key={trip.id}>
                        <TD>
                          <div className="font-mono text-indigo-400 font-bold text-[10px] uppercase">{trip.deliveryCode}</div>
                          <div className="text-slate-200 font-semibold text-xs truncate max-w-[150px]">{routesMap[trip.routeId] || 'Carga Local'}</div>
                          <div className="text-[10px] text-slate-500 truncate max-w-[150px]">Cliente: {clientsMap[trip.clientId] || 'Cliente'}</div>
                        </TD>
                        <TD className="text-xs text-slate-300">{operatorsMap[trip.operatorId] || 'Operador asignado'}</TD>
                        <TD>
                          <div className="text-xs text-slate-355">{new Date(trip.date).toLocaleDateString()}</div>
                          <div className="text-[10px] text-slate-500">{trip.scheduledTime}</div>
                        </TD>
                        <TD className="text-center">
                          <Badge variant={deliveryStatusVariant(trip.status)}>
                            {deliveryStatusLabel(trip.status)}
                          </Badge>
                          {trip.delayMin > 0 && (
                            <span className="block text-[9px] text-rose-400 mt-0.5">+{trip.delayMin}m retraso</span>
                          )}
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              )
            ) : (
              /* Maintenance tab content */
              maintenanceHistory.length === 0 ? (
                <EmptyState variant="block" message="Esta unidad no cuenta con registros de taller." />
              ) : (
                <div className="space-y-3">
                  {maintenanceHistory.map((record) => (
                    <div
                      key={record.id}
                      className="bg-slate-900/40 border border-slate-800/80 p-3.5 rounded-lg space-y-2 hover:border-slate-700/60 transition"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] text-slate-500 font-mono block">{new Date(record.date).toLocaleDateString()}</span>
                          <span className="text-xs font-bold text-slate-200">{record.description}</span>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <Badge variant={maintenanceStatusVariant(record.status)}>
                            {maintenanceStatusLabel(record.status)}
                          </Badge>
                          <Badge variant={maintenanceTypeVariant(record.type)}>
                            {maintenanceTypeLabel(record.type)}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-2 py-1.5 border-t border-b border-slate-850 text-[11px] text-slate-400">
                        <div>
                          <span className="text-slate-500 block text-[9px] uppercase font-semibold">Taller / Proveedor</span>
                          <span className="text-slate-300 font-medium">{record.provider}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[9px] uppercase font-semibold">Costo Real/Est.</span>
                          <span className="text-emerald-400 font-bold font-mono">${record.cost.toFixed(2)}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[9px] uppercase font-semibold">Kilometraje al taller</span>
                          <span className="text-slate-300 font-mono">{record.odometerKm.toLocaleString()} km</span>
                        </div>
                      </div>

                      {/* Observations / Notes */}
                      {record.notes && (
                        <div className="bg-slate-950/40 p-2 rounded border border-slate-850 text-xxs space-y-1">
                          <span className="font-bold text-slate-400 flex items-center gap-1 uppercase tracking-wider text-[9px]">
                            <Clipboard className="h-3 w-3 text-indigo-400" /> Observaciones del Mecánico
                          </span>
                          <p className="text-slate-300 font-sans italic">{record.notes}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
