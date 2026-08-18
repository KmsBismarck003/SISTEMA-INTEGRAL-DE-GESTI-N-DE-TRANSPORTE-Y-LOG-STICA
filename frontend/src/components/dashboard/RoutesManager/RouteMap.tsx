import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface RouteMapProps {
  originLat?: number;
  originLng?: number;
  destinationLat?: number;
  destinationLng?: number;
  geometry?: string;
  alternatives?: any[];
  selectedAlternativeIndex?: number;
  onSelectAlternative?: (index: number) => void;
  onClickMap?: (lat: number, lng: number) => void;
  onMarkerDragEnd?: (type: 'origin' | 'destination', lat: number, lng: number) => void;
  selectionMode?: 'origin' | 'destination' | 'none';
  height?: string;
}

export const RouteMap: React.FC<RouteMapProps> = ({
  originLat,
  originLng,
  destinationLat,
  destinationLng,
  geometry,
  alternatives,
  selectedAlternativeIndex = 0,
  onSelectAlternative,
  onClickMap,
  onMarkerDragEnd,
  selectionMode = 'none',
  height = '300px',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Re-bind map click handler whenever selectionMode or onClickMap changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.off('click');
    
    if (selectionMode !== 'none' && onClickMap) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onClickMap(e.latlng.lat, e.latlng.lng);
      });
      // Change map cursor to crosshair when placing points
      mapContainerRef.current?.classList.add('cursor-crosshair');
    } else {
      mapContainerRef.current?.classList.remove('cursor-crosshair');
    }
  }, [selectionMode, onClickMap]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Initialize map if not already done
    if (!mapRef.current) {
      mapRef.current = L.map(mapContainerRef.current, {
        zoomControl: true,
        scrollWheelZoom: true,
      }).setView([23.6345, -102.5528], 5); // Default center on Mexico

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(mapRef.current);

      layerGroupRef.current = L.layerGroup().addTo(mapRef.current);
    }

    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;

    if (!layerGroup) return;

    // Clear previous layers
    layerGroup.clearLayers();

    const markers: L.Marker[] = [];

    // Custom styled icons
    const originIcon = L.divIcon({
      html: `<div style="background-color: #10B981; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 6px rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center;"><span style="width: 4px; height: 4px; background-color: white; border-radius: 50%;"></span></div>`,
      className: 'custom-origin-icon',
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });

    const destIcon = L.divIcon({
      html: `<div style="background-color: #EF4444; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 6px rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center;"><span style="width: 4px; height: 4px; background-color: white; border-radius: 50%;"></span></div>`,
      className: 'custom-dest-icon',
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });

    // Add markers
    if (originLat && originLng) {
      const originMarker = L.marker([originLat, originLng], { 
        icon: originIcon,
        draggable: true 
      })
        .bindPopup('Origen (Arrastra para mover)')
        .addTo(layerGroup);

      originMarker.on('dragend', (event) => {
        const marker = event.target;
        const position = marker.getLatLng();
        if (onMarkerDragEnd) {
          onMarkerDragEnd('origin', position.lat, position.lng);
        }
      });

      markers.push(originMarker);
    }

    if (destinationLat && destinationLng) {
      const destMarker = L.marker([destinationLat, destinationLng], { 
        icon: destIcon,
        draggable: true
      })
        .bindPopup('Destino (Arrastra para mover)')
        .addTo(layerGroup);

      destMarker.on('dragend', (event) => {
        const marker = event.target;
        const position = marker.getLatLng();
        if (onMarkerDragEnd) {
          onMarkerDragEnd('destination', position.lat, position.lng);
        }
      });

      markers.push(destMarker);
    }

    // Add geometry (route line)
    let routeLayer: L.Layer | null = null;
    
    if (alternatives && alternatives.length > 0) {
      alternatives.forEach((alt, idx) => {
        if (!alt.geometry) return;
        try {
          const geojson = JSON.parse(alt.geometry);
          const isSelected = selectedAlternativeIndex === idx;
          
          const polylineLayer = L.geoJSON(geojson, {
            style: {
              color: isSelected ? '#6366F1' : '#475569', // Indigo for selected, slate for others
              weight: isSelected ? 6 : 4,
              opacity: isSelected ? 0.9 : 0.4,
            }
          });

          polylineLayer.on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            if (onSelectAlternative) {
              onSelectAlternative(idx);
            }
          });

          polylineLayer.addTo(layerGroup);
          
          if (isSelected) {
            routeLayer = polylineLayer;
          } else if (!routeLayer && idx === 0) {
            routeLayer = polylineLayer;
          }
        } catch (err) {
          console.error('Error parsing route geometry alternative:', err);
        }
      });
    } else if (geometry) {
      try {
        const geojson = JSON.parse(geometry);
        routeLayer = L.geoJSON(geojson, {
          style: {
            color: '#6366F1', // Indigo-500
            weight: 5,
            opacity: 0.8,
          },
        }).addTo(layerGroup);
      } catch (err) {
        console.error('Error parsing route geometry:', err);
      }
    }

    // Fit map bounds
    if (routeLayer && 'getBounds' in routeLayer) {
      map.fitBounds((routeLayer as L.GeoJSON).getBounds(), { padding: [40, 40] });
    } else if (markers.length === 2) {
      const bounds = L.latLngBounds(
        [originLat!, originLng!],
        [destinationLat!, destinationLng!]
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    } else if (markers.length === 1) {
      map.setView([markers[0].getLatLng().lat, markers[0].getLatLng().lng], 13);
    }

    // Trigger window resize event to force Leaflet to recalculate its container size
    setTimeout(() => {
      map.invalidateSize();
    }, 100);

  }, [originLat, originLng, destinationLat, destinationLng, geometry, alternatives, selectedAlternativeIndex]);

  // Clean up map on unmount
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div 
      className="relative rounded-lg overflow-hidden border border-slate-700 bg-slate-800" 
      style={{ height }}
    >
      <div ref={mapContainerRef} className="w-full h-full z-0" />
    </div>
  );
};

export default RouteMap;
