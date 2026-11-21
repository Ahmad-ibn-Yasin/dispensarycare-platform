import React, { useEffect, useRef, useState } from 'react';
import { MapPin, ExternalLink, RefreshCw } from 'lucide-react';
import type { PharmacySummary } from '../types';

interface PharmacyLocationMapProps {
  centerLat?: number;
  centerLng?: number;
  zoom?: number;
  pharmacies?: PharmacySummary[];
  userLocation?: { lat: number; lng: number } | null;
  selectedPharmacyId?: number | null;
  onSelectPharmacy?: (pharmacy: PharmacySummary) => void;
  onSelectCoordinates?: (lat: number, lng: number) => void;
  height?: string;
  allowClickToPick?: boolean;
}

export const PharmacyLocationMap: React.FC<PharmacyLocationMapProps> = ({
  centerLat = 32.5833, // Default: Mianwali, Pakistan
  centerLng = 71.5333,
  zoom = 13,
  pharmacies = [],
  userLocation = null,
  selectedPharmacyId = null,
  onSelectPharmacy,
  onSelectCoordinates,
  height = '420px',
  allowClickToPick = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const [mapLoaded, setMapLoaded] = useState<boolean>(false);
  const [mapError, setMapError] = useState<boolean>(false);
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number } | null>(
    centerLat && centerLng ? { lat: centerLat, lng: centerLng } : null
  );

  // Dynamic Leaflet Loader
  useEffect(() => {
    let isMounted = true;

    const initMap = async () => {
      try {
        if (!(window as any).L) {
          // Inject Leaflet CSS
          if (!document.getElementById('leaflet-css')) {
            const link = document.createElement('link');
            link.id = 'leaflet-css';
            link.rel = 'stylesheet';
            link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
            document.head.appendChild(link);
          }

          // Inject Leaflet Script
          await new Promise((resolve, reject) => {
            if (document.getElementById('leaflet-js')) {
              const timer = setInterval(() => {
                if ((window as any).L) {
                  clearInterval(timer);
                  resolve((window as any).L);
                }
              }, 50);
              return;
            }
            const script = document.createElement('script');
            script.id = 'leaflet-js';
            script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
            script.onload = () => resolve((window as any).L);
            script.onerror = () => reject(new Error('Leaflet load failed'));
            document.head.appendChild(script);
          });
        }

        if (!isMounted || !containerRef.current) return;
        const L = (window as any).L;

        // Cleanup existing map if present
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        }

        const map = L.map(containerRef.current, {
          center: [centerLat, centerLng],
          zoom: zoom,
          zoomControl: true
        });

        // Add OpenStreetMap standard tiles
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 19
        }).addTo(map);

        mapInstanceRef.current = map;
        setMapLoaded(true);

        // Click on map to pick location
        if (allowClickToPick) {
          map.on('click', (e: any) => {
            const { lat, lng } = e.latlng;
            const fixedLat = parseFloat(lat.toFixed(6));
            const fixedLng = parseFloat(lng.toFixed(6));
            setSelectedCoords({ lat: fixedLat, lng: fixedLng });
            if (onSelectCoordinates) {
              onSelectCoordinates(fixedLat, fixedLng);
            }
          });
        }
      } catch (err) {
        console.warn('Leaflet map initialization failed, falling back to SVG map:', err);
        if (isMounted) setMapError(true);
      }
    };

    initMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update center when centerLat / centerLng changes
  useEffect(() => {
    if (mapInstanceRef.current && centerLat && centerLng) {
      mapInstanceRef.current.setView([centerLat, centerLng], zoom);
    }
  }, [centerLat, centerLng, zoom]);

  // Update Markers when pharmacies or userLocation change
  useEffect(() => {
    if (!mapInstanceRef.current || !(window as any).L) return;
    const L = (window as any).L;
    const map = mapInstanceRef.current;

    // Clear old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    // 1. Add User Location Marker (Blue pulse)
    if (userLocation && userLocation.lat && userLocation.lng) {
      const userIcon = L.divIcon({
        className: 'dc-user-marker',
        html: `
          <div style="position:relative; width:28px; height:28px; display:flex; align-items:center; justify-content:center;">
            <div style="position:absolute; width:100%; height:100%; border-radius:50%; background:#3b82f6; opacity:0.3; animation:ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
            <div style="width:16px; height:16px; border-radius:50%; background:#2563eb; border:3px solid #ffffff; box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      const userMarker = L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
        .addTo(map)
        .bindPopup(`
          <div style="font-family:sans-serif; font-size:12px; font-weight:bold; color:#1e3a8a;">
            📍 Your Detected Location
          </div>
        `);
      markersRef.current.push(userMarker);
    }

    // 2. Add Pharmacy Markers (Emerald green pins)
    pharmacies.forEach(p => {
      if (!p.latitude || !p.longitude) return;
      const isSelected = selectedPharmacyId === p.id;

      const pinColor = isSelected ? '#087653' : '#159B72';
      const scale = isSelected ? '1.2' : '1.0';

      const pharmIcon = L.divIcon({
        className: 'dc-pharm-marker',
        html: `
          <div style="transform: scale(${scale}); transition: transform 0.2s; cursor: pointer; display: flex; flex-direction: column; align-items: center;">
            <div style="background:${pinColor}; color:white; border-radius:12px; padding:4px 8px; font-size:10px; font-weight:800; font-family:sans-serif; box-shadow:0 3px 8px rgba(0,0,0,0.25); white-space:nowrap; border:2px solid #ffffff; display:flex; align-items:center; gap:4px;">
              <span>🏥</span>
              <span>${p.name}</span>
              ${p.distance_text ? `<span style="background:rgba(255,255,255,0.25); padding:1px 4px; border-radius:4px; font-size:9px;">${p.distance_text}</span>` : ''}
            </div>
            <div style="width: 0; height: 0; border-left: 6px solid transparent; border-right: 6px solid transparent; border-top: 7px solid ${pinColor}; margin-top:-1px;"></div>
          </div>
        `,
        iconSize: [120, 36],
        iconAnchor: [60, 36]
      });

      const marker = L.marker([p.latitude, p.longitude], { icon: pharmIcon }).addTo(map);

      const popupHtml = `
        <div style="font-family:sans-serif; font-size:12px; color:#172B35; padding:2px; min-width:180px;">
          <div style="font-weight:900; font-size:13px; color:#087653; margin-bottom:2px;">${p.name}</div>
          <div style="font-size:11px; color:#718096; margin-bottom:6px;">${p.address}, ${p.city}</div>
          ${p.distance_text ? `<div style="font-size:11px; font-weight:bold; color:#159B72; margin-bottom:6px;">📍 ${p.distance_text}</div>` : ''}
          <div style="display:flex; gap:6px; margin-top:8px;">
            <a href="https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}" target="_blank" rel="noreferrer" style="font-size:10px; font-weight:bold; background:#F7FAF9; border:1px solid #cbd5e1; padding:4px 8px; border-radius:6px; text-decoration:none; color:#172B35; display:inline-flex; align-items:center; gap:3px;">
              Navigate ↗
            </a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);

      marker.on('click', () => {
        if (onSelectPharmacy) onSelectPharmacy(p);
      });

      markersRef.current.push(marker);
    });

    // 3. Add Selected/Picked Location Pin (for owner location setup)
    if (allowClickToPick && selectedCoords) {
      const pickIcon = L.divIcon({
        className: 'dc-pick-marker',
        html: `
          <div style="background:#e11d48; color:white; border-radius:50%; width:24px; height:24px; display:flex; align-items:center; justify-content:center; font-weight:bold; font-size:12px; border:2px solid white; box-shadow:0 3px 8px rgba(0,0,0,0.3);">
            📍
          </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });

      const pickMarker = L.marker([selectedCoords.lat, selectedCoords.lng], { icon: pickIcon })
        .addTo(map)
        .bindPopup(`
          <div style="font-family:sans-serif; font-size:11px; font-weight:bold; color:#be123c;">
            Selected Shop Location<br/>
            Lat: ${selectedCoords.lat}<br/>
            Lng: ${selectedCoords.lng}
          </div>
        `);
      markersRef.current.push(pickMarker);
    }
  }, [pharmacies, userLocation, selectedPharmacyId, selectedCoords, allowClickToPick]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-soft bg-slate-50" style={{ height }}>
      {/* Real OpenStreetMap Leaflet Container */}
      <div ref={containerRef} className="w-full h-full z-10" />

      {/* Fallback View (if map is loading or offline) */}
      {!mapLoaded && !mapError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50/80 backdrop-blur-xs z-20 space-y-2">
          <RefreshCw className="w-6 h-6 animate-spin text-[#159B72]" />
          <span className="text-xs font-semibold text-[#718096]">Loading OpenStreetMap tiles...</span>
        </div>
      )}

      {/* Fallback Interactive SVG Map if Leaflet is blocked */}
      {mapError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F7FAF9] p-6 z-20 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-[#087653] flex items-center justify-center font-bold">
            <MapPin className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-bold text-sm text-[#172B35]">DispensaryCare Location Matrix</h4>
            <p className="text-xs text-[#718096]">
              Coordinates: {centerLat.toFixed(4)}, {centerLng.toFixed(4)} • {pharmacies.length} verified pharmacies mapped.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 max-w-md pt-2">
            {pharmacies.slice(0, 4).map(p => (
              <a
                key={p.id}
                href={`https://www.google.com/maps/search/?api=1&query=${p.latitude || centerLat},${p.longitude || centerLng}`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#172B35] hover:border-[#159B72] transition flex items-center space-x-1 shadow-2xs"
              >
                <span>{p.name}</span>
                {p.distance_text && <span className="text-[10px] text-[#159B72]">({p.distance_text})</span>}
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Map Control Bar Overlay */}
      <div className="absolute top-3 right-3 z-20 flex items-center space-x-2">
        {allowClickToPick && selectedCoords && (
          <div className="bg-white/95 backdrop-blur-xs px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm text-[11px] font-mono font-bold text-[#172B35] flex items-center space-x-1.5">
            <MapPin className="w-3.5 h-3.5 text-rose-500" />
            <span>{selectedCoords.lat}, {selectedCoords.lng}</span>
          </div>
        )}
      </div>

      {/* Notice on bottom left */}
      <div className="absolute bottom-2 left-3 z-20 pointer-events-none">
        <span className="text-[10px] font-medium text-slate-500 bg-white/80 px-2 py-0.5 rounded-md backdrop-blur-xs">
          OpenStreetMap • Free & Open Geodata
        </span>
      </div>
    </div>
  );
};
