import React, { useState } from 'react';
import { Card, Input, Button, Alert, Select, LoadingBlock } from '../../ui';
import {
  requestRouteRecommendation,
  acceptRouteRecommendation,
  rejectRouteRecommendation,
} from '../../../services/routing.service';
import type { RouteRecommendation } from '../../../services/routing.service';
import { RouteMap } from './RouteMap';
import { RouteAlternativeList } from './RouteAlternativeList';
import { RouteRecommendationFactors } from './RouteRecommendationFactors';
import { useVehicles } from '../../../hooks/useVehicles';
import { useDeliveries } from '../../../hooks/useDeliveries';
import { useOperators } from '../../../hooks/useOperators';
import { useRoutes } from '../../../hooks/useRoutes';
import { geocodeAddress, reverseGeocodeAddress } from '../../../services/routes.service';
import { Compass, Award, Check, X, Info, MapPin, Navigation, Search, AlertCircle } from 'lucide-react';

interface RouteCalculatorProps {
  onSuccess: (msg: string) => void;
}

export const RouteCalculator: React.FC<RouteCalculatorProps> = ({ onSuccess }) => {
  const { vehicles, loading: loadingVehicles } = useVehicles();
  const { deliveries, loading: loadingDeliveries } = useDeliveries();
  const { operators, loading: loadingOperators } = useOperators();
  const { routes, loading: loadingRoutes } = useRoutes();

  const [origin, setOrigin] = useState('');
  const [originCoords, setOriginCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [destination, setDestination] = useState('');
  const [destinationCoords, setDestinationCoords] = useState<{ lat: number; lng: number } | null>(null);
  
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedDeliveryId, setSelectedDeliveryId] = useState('');
  const [selectedOperatorId, setSelectedOperatorId] = useState('');

  const [loading, setLoading] = useState(false);
  const [geocoding, setGeocoding] = useState<string | null>(null);
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recommendation, setRecommendation] = useState<RouteRecommendation | null>(null);
  const [selectedAltIndex, setSelectedAltIndex] = useState<number>(0);
  
  // Interactive map state
  const [mapSelectionMode, setMapSelectionMode] = useState<'origin' | 'destination' | 'none'>('none');
  const [geolocationError, setGeolocationError] = useState<string | null>(null);

  // Autofill form when a delivery is selected
  const handleDeliveryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const deliveryId = e.target.value;
    setSelectedDeliveryId(deliveryId);
    if (!deliveryId) return;

    const delivery = deliveries.find((d) => d.id === deliveryId);
    if (delivery) {
      if (delivery.vehicleId) setSelectedVehicleId(delivery.vehicleId);
      if (delivery.operatorId) setSelectedOperatorId(delivery.operatorId);
      
      const route = routes.find((r) => r.id === delivery.routeId);
      if (route) {
        setOrigin(route.origin);
        setDestination(route.destination);
        if (route.originLat && route.originLng) {
          setOriginCoords({ lat: route.originLat, lng: route.originLng });
        } else {
          setOriginCoords(null);
          // Try auto-geocoding route name
          triggerAutoGeocode(route.origin, 'origin');
        }
        if (route.destinationLat && route.destinationLng) {
          setDestinationCoords({ lat: route.destinationLat, lng: route.destinationLng });
        } else {
          setDestinationCoords(null);
          // Try auto-geocoding route name
          triggerAutoGeocode(route.destination, 'destination');
        }
      }
    }
  };

  const triggerAutoGeocode = async (addressText: string, type: 'origin' | 'destination') => {
    if (!addressText.trim()) return;
    try {
      const res = await geocodeAddress(addressText);
      if (type === 'origin') {
        setOriginCoords({ lat: res.lat, lng: res.lng });
      } else {
        setDestinationCoords({ lat: res.lat, lng: res.lng });
      }
    } catch (err) {
      console.warn(`Failed to auto-geocode route ${type} name: ${addressText}`);
    }
  };

  // Browser Geolocation
  const handleUseMyLocation = () => {
    setGeolocationError(null);
    if (!navigator.geolocation) {
      setGeolocationError('La geolocalización no está soportada por su navegador.');
      return;
    }

    setGeocoding('origin');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setOriginCoords({ lat: latitude, lng: longitude });
        try {
          const res = await reverseGeocodeAddress(latitude, longitude);
          setOrigin(res.displayName);
        } catch (err) {
          setOrigin(`Ubicación actual (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
        } finally {
          setGeocoding(null);
        }
      },
      (err) => {
        console.error(err);
        setGeolocationError('Permiso de geolocalización denegado. Puede seleccionar el origen en el mapa.');
        setGeocoding(null);
      }
    );
  };

  // Textual address geocoding searches
  const handleGeocodeSearch = async (type: 'origin' | 'destination') => {
    const addressText = type === 'origin' ? origin : destination;
    if (!addressText.trim()) {
      setError(`Ingrese un nombre de ${type === 'origin' ? 'origen' : 'destino'} válido para buscar.`);
      return;
    }

    setGeocoding(type);
    setError(null);
    try {
      const res = await geocodeAddress(addressText);
      if (type === 'origin') {
        setOriginCoords({ lat: res.lat, lng: res.lng });
        setOrigin(res.displayName);
      } else {
        setDestinationCoords({ lat: res.lat, lng: res.lng });
        setDestination(res.displayName);
      }
    } catch (err) {
      setError(`No fue posible encontrar la ubicación: "${addressText}". Escriba una dirección más específica.`);
    } finally {
      setGeocoding(null);
    }
  };

  // Map clicks
  const handleMapClick = async (lat: number, lng: number) => {
    if (mapSelectionMode === 'origin') {
      setOriginCoords({ lat, lng });
      setOrigin(`Ubicando origen...`);
      setMapSelectionMode('none');
      try {
        const res = await reverseGeocodeAddress(lat, lng);
        setOrigin(res.displayName);
      } catch (err) {
        setOrigin(`Coordenadas: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      }
    } else if (mapSelectionMode === 'destination') {
      setDestinationCoords({ lat, lng });
      setDestination(`Ubicando destino...`);
      setMapSelectionMode('none');
      try {
        const res = await reverseGeocodeAddress(lat, lng);
        setDestination(res.displayName);
      } catch (err) {
        setDestination(`Coordenadas: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      }
    }
  };

  // Marker dragging
  const handleMarkerDragEnd = async (type: 'origin' | 'destination', lat: number, lng: number) => {
    if (type === 'origin') {
      setOriginCoords({ lat, lng });
      try {
        const res = await reverseGeocodeAddress(lat, lng);
        setOrigin(res.displayName);
      } catch (err) {
        setOrigin(`Coordenadas: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      }
    } else if (type === 'destination') {
      setDestinationCoords({ lat, lng });
      try {
        const res = await reverseGeocodeAddress(lat, lng);
        setDestination(res.displayName);
      } catch (err) {
        setDestination(`Coordenadas: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      }
    }
  };

  // Principal analysis triggering
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin.trim() || !destination.trim()) {
      setError('Por favor ingrese origen y destino.');
      return;
    }
    if (!selectedVehicleId) {
      setError('Debe seleccionar un vehículo real para realizar el análisis de scoring.');
      return;
    }

    setLoading(true);
    setError(null);
    setRecommendation(null);
    setSelectedAltIndex(0);

    let oCoords = originCoords;
    let dCoords = destinationCoords;

    // Auto geocode if coordinates are missing before routing
    if (!oCoords) {
      try {
        const res = await geocodeAddress(origin);
        oCoords = { lat: res.lat, lng: res.lng };
        setOriginCoords(oCoords);
        setOrigin(res.displayName);
      } catch (err) {
        setError('No fue posible geocodificar el origen. Escriba una dirección más específica.');
        setLoading(false);
        return;
      }
    }

    if (!dCoords) {
      try {
        const res = await geocodeAddress(destination);
        dCoords = { lat: res.lat, lng: res.lng };
        setDestinationCoords(dCoords);
        setDestination(res.displayName);
      } catch (err) {
        setError('No fue posible geocodificar el destino. Escriba una dirección más específica.');
        setLoading(false);
        return;
      }
    }

    try {
      const res = await requestRouteRecommendation({
        origin: origin.trim(),
        destination: destination.trim(),
        vehicleId: selectedVehicleId,
        deliveryId: selectedDeliveryId || undefined,
        operatorId: selectedOperatorId || undefined,
      });
      setRecommendation(res);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || 'No fue posible calcular nuevas rutas en este momento.');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async () => {
    if (!recommendation) return;
    setDecisionLoading(true);
    setError(null);
    try {
      await acceptRouteRecommendation(recommendation.id, selectedAltIndex);
      onSuccess('Planificación de viaje aceptada y ruta guardada en el sistema.');
      // Reset form
      setRecommendation(null);
      setOrigin('');
      setOriginCoords(null);
      setDestination('');
      setDestinationCoords(null);
      setSelectedVehicleId('');
      setSelectedDeliveryId('');
      setSelectedOperatorId('');
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || 'Error al aceptar la recomendación.');
    } finally {
      setDecisionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!recommendation) return;
    setDecisionLoading(true);
    setError(null);
    try {
      await rejectRouteRecommendation(recommendation.id);
      onSuccess('Planificación de viaje rechazada.');
      // Reset form
      setRecommendation(null);
      setOrigin('');
      setOriginCoords(null);
      setDestination('');
      setDestinationCoords(null);
      setSelectedVehicleId('');
      setSelectedDeliveryId('');
      setSelectedOperatorId('');
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || 'Error al rechazar la recomendación.');
    } finally {
      setDecisionLoading(false);
    }
  };

  const currentAlternative =
    recommendation && recommendation.alternatives && recommendation.alternatives.length > selectedAltIndex
      ? recommendation.alternatives[selectedAltIndex]
      : null;

  const isDataLoading = loadingVehicles || loadingDeliveries || loadingOperators || loadingRoutes;

  if (isDataLoading) {
    return <LoadingBlock />;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Col 1: Inputs & Controls */}
      <div className="lg:col-span-4 space-y-8">
        <Card className="p-5 border border-slate-800 bg-slate-900/60 backdrop-blur-md">
          <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-1.5 font-sans">
            <Compass className="h-4 w-4 text-indigo-400" />
            Parámetros del Viaje
          </h3>
          
          <form onSubmit={handleSearch} className="space-y-4">
            {/* Delivery Select */}
            <div className="space-y-1">
              <Select
                id="delivery-select"
                label="Entrega a asociar (Opcional)"
                value={selectedDeliveryId}
                onChange={handleDeliveryChange}
                disabled={loading || decisionLoading}
              >
                <option value="">-- Ninguna entrega seleccionada --</option>
                {deliveries
                  .filter((d) => d.status !== 'COMPLETADO' && d.status !== 'ENTREGADO')
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.deliveryCode} (Ruta sugerida: {routes.find((r) => r.id === d.routeId)?.name || 'Sin asignar'})
                    </option>
                  ))}
              </Select>
            </div>

            {/* Origin address and options */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label htmlFor="origin-input" className="text-xs font-semibold text-slate-400">Origen</label>
                {geolocationError && (
                  <span className="text-[10px] text-rose-400 flex items-center gap-0.5">
                    <AlertCircle className="h-3 w-3" /> Error de geolocalización
                  </span>
                )}
              </div>
              <div className="relative">
                <Input
                  id="origin-input"
                  value={origin}
                  onChange={(e) => {
                    setOrigin(e.target.value);
                    if (originCoords) setOriginCoords(null); // Clear coordinates if user types manually to force resolve
                  }}
                  placeholder="Calle, ciudad o CEDIS de partida"
                  required
                  disabled={loading || decisionLoading}
                  className="pr-10"
                />
                <button
                  type="button"
                  id="btn-search-origin"
                  onClick={() => handleGeocodeSearch('origin')}
                  disabled={loading || decisionLoading || geocoding === 'origin'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  title="Geocodificar dirección"
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>
              
              <div className="flex gap-2 pt-0.5">
                <Button
                  type="button"
                  id="btn-locate-origin"
                  variant="secondary"
                  size="sm"
                  onClick={handleUseMyLocation}
                  disabled={loading || decisionLoading || geocoding === 'origin'}
                  className="flex-1 text-[11px] justify-center py-1.5 bg-slate-950/60 hover:bg-slate-800"
                >
                  <Navigation className="h-3 w-3 mr-1" />
                  Mi ubicación
                </Button>
                <Button
                  type="button"
                  id="btn-map-select-origin"
                  variant={mapSelectionMode === 'origin' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setMapSelectionMode(mapSelectionMode === 'origin' ? 'none' : 'origin')}
                  disabled={loading || decisionLoading}
                  className="flex-1 text-[11px] justify-center py-1.5 bg-slate-950/60 hover:bg-slate-800"
                >
                  <MapPin className="h-3 w-3 mr-1 text-emerald-400" />
                  Elegir en mapa
                </Button>
              </div>
            </div>

            {/* Destination address and options */}
            <div className="space-y-2">
              <label htmlFor="destination-input" className="text-xs font-semibold text-slate-400 block">Destino</label>
              <div className="relative">
                <Input
                  id="destination-input"
                  value={destination}
                  onChange={(e) => {
                    setDestination(e.target.value);
                    if (destinationCoords) setDestinationCoords(null);
                  }}
                  placeholder="Calle, ciudad o local de destino"
                  required
                  disabled={loading || decisionLoading}
                  className="pr-10"
                />
                <button
                  type="button"
                  id="btn-search-destination"
                  onClick={() => handleGeocodeSearch('destination')}
                  disabled={loading || decisionLoading || geocoding === 'destination'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  title="Geocodificar dirección"
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>
              
              <div className="flex gap-2 pt-0.5">
                <Button
                  type="button"
                  id="btn-map-select-destination"
                  variant={mapSelectionMode === 'destination' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setMapSelectionMode(mapSelectionMode === 'destination' ? 'none' : 'destination')}
                  disabled={loading || decisionLoading}
                  className="w-full text-[11px] justify-center py-1.5 bg-slate-950/60 hover:bg-slate-800"
                >
                  <MapPin className="h-3 w-3 mr-1 text-rose-400" />
                  Elegir en mapa
                </Button>
              </div>
            </div>

            {/* Vehicle Select */}
            <div className="space-y-1">
              <Select
                id="vehicle-select"
                label="Vehículo asignado"
                value={selectedVehicleId}
                onChange={(e) => setSelectedVehicleId(e.target.value)}
                required
                disabled={loading || decisionLoading}
              >
                <option value="">-- Seleccionar vehículo real --</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plate} - {v.brand} {v.model} ({v.status})
                  </option>
                ))}
              </Select>
            </div>

            {/* Operator Select */}
            <div className="space-y-1">
              <Select
                id="operator-select"
                label="Chofer / Operador (Opcional)"
                value={selectedOperatorId}
                onChange={(e) => setSelectedOperatorId(e.target.value)}
                disabled={loading || decisionLoading}
              >
                <option value="">-- Seleccionar operador --</option>
                {operators.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.status})
                  </option>
                ))}
              </Select>
            </div>

            {/* Preliminary coordinates indicator */}
            {(originCoords || destinationCoords) && (
              <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-850 text-xxs text-slate-400 space-y-1">
                <span className="font-semibold block text-slate-300">Coordenadas del plan de viaje:</span>
                {originCoords && (
                  <div className="flex justify-between font-mono">
                    <span>Origen:</span>
                    <span>{originCoords.lat.toFixed(5)}, {originCoords.lng.toFixed(5)}</span>
                  </div>
                )}
                {destinationCoords && (
                  <div className="flex justify-between font-mono">
                    <span>Destino:</span>
                    <span>{destinationCoords.lat.toFixed(5)}, {destinationCoords.lng.toFixed(5)}</span>
                  </div>
                )}
              </div>
            )}

            <div className="pt-2">
              <Button
                type="submit"
                id="btn-analyze-route"
                variant="primary"
                isLoading={loading}
                disabled={decisionLoading || !origin.trim() || !destination.trim() || !selectedVehicleId}
                className="w-full justify-center"
              >
                <Compass className="h-4 w-4 mr-1.5" />
                Analizar ruta
              </Button>
            </div>
          </form>
        </Card>

        {error && (
          <Alert variant="error" className="animate-fadeIn">
            {error}
          </Alert>
        )}
      </div>

      {/* Col 2: Map & Recommendations */}
      <div className="lg:col-span-8 space-y-8">
        {/* Map selection helper overlay */}
        {mapSelectionMode !== 'none' && (
          <div className="p-3 bg-indigo-950/80 border border-indigo-500/30 text-indigo-200 text-xs rounded-xl flex justify-between items-center animate-pulse">
            <span className="flex items-center gap-1.5">
              <Info className="h-4 w-4 text-indigo-400" />
              Haga clic sobre el mapa para establecer el {mapSelectionMode === 'origin' ? 'Origen' : 'Destino'}.
            </span>
            <button
              onClick={() => setMapSelectionMode('none')}
              className="text-[10px] uppercase font-bold text-slate-400 hover:text-slate-100 px-2 py-0.5 border border-slate-700 rounded bg-slate-900"
            >
              Cancelar
            </button>
          </div>
        )}

        {/* Map Container */}
        <div className="relative">
          <RouteMap
            originLat={originCoords?.lat}
            originLng={originCoords?.lng}
            destinationLat={destinationCoords?.lat}
            destinationLng={destinationCoords?.lng}
            alternatives={recommendation?.alternatives}
            selectedAlternativeIndex={selectedAltIndex}
            onSelectAlternative={(index) => setSelectedAltIndex(index)}
            onClickMap={handleMapClick}
            onMarkerDragEnd={handleMarkerDragEnd}
            selectionMode={mapSelectionMode}
            height="420px"
          />
          {loading && (
            <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs z-10 flex flex-col items-center justify-center rounded-lg">
              <LoadingBlock />
              <span className="text-xs text-slate-400 font-mono mt-2 animate-pulse">Analizando rutas...</span>
            </div>
          )}
        </div>

        {/* recommendation result dashboard */}
        {recommendation && currentAlternative && (
          <div className="space-y-8 animate-fadeIn">
            <div className="border-t border-slate-800 pt-4">
              <h3 className="text-base font-bold text-slate-200 mb-4 flex items-center gap-2">
                <Award className="h-5 w-5 text-indigo-400" />
                Análisis de rutas
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left Column: Alternatives List and Score Summary */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Alternativas calculadas
                  </h4>
                  
                  {recommendation.alternatives && (
                    <RouteAlternativeList
                      alternatives={recommendation.alternatives}
                      selectedAlternativeIndex={selectedAltIndex}
                      onSelectAlternative={(index) => setSelectedAltIndex(index)}
                    />
                  )}

                  {/* Why this recommendation callout */}
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-850 text-slate-300 space-y-2">
                    <span className="font-bold text-xs text-slate-200 flex items-center gap-1.5">
                      <Info className="h-4 w-4 text-indigo-400 shrink-0" />
                      ¿Por qué se recomienda?
                    </span>
                    <p className="text-xxs text-slate-400 leading-relaxed whitespace-pre-line font-sans pl-5.5">
                      {recommendation.recommendationReason}
                    </p>
                  </div>

                  {/* Decision Actions */}
                  <div className="flex gap-3 pt-2">
                    <Button
                      id="btn-accept-route"
                      variant="primary"
                      onClick={handleAccept}
                      isLoading={decisionLoading}
                      className="flex-1 justify-center py-2.5"
                    >
                      <Check className="h-4 w-4 mr-1.5" />
                      Usar esta ruta
                    </Button>
                    <Button
                      id="btn-reject-route"
                      variant="secondary"
                      onClick={handleReject}
                      isLoading={decisionLoading}
                      disabled={decisionLoading}
                      className="border border-rose-500/20 text-rose-400 hover:bg-rose-950/20 px-4"
                    >
                      <X className="h-4 w-4 mr-1.5" />
                      Rechazar
                    </Button>
                  </div>
                </div>

                {/* Right Column: In-depth scoring factors */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Factores y Métricas Operativas
                  </h4>

                  <RouteRecommendationFactors alternative={currentAlternative} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RouteCalculator;
