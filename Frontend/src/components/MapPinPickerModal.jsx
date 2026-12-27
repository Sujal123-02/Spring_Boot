import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MapPin, X, Check } from 'lucide-react';

const CITY_CENTERS = {
  Pune: [73.8567, 18.5204],
  Mumbai: [72.8777, 19.076]
};

export const MapPinPickerModal = ({
  open,
  city = 'Pune',
  initialLatitude,
  initialLongitude,
  onClose,
  onConfirm
}) => {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  const defaultCenter = CITY_CENTERS[city] || CITY_CENTERS.Pune;
  const parsedLat = initialLatitude !== '' && initialLatitude != null ? parseFloat(initialLatitude) : NaN;
  const parsedLng = initialLongitude !== '' && initialLongitude != null ? parseFloat(initialLongitude) : NaN;
  const hasInitial = Number.isFinite(parsedLat) && Number.isFinite(parsedLng);

  const [coords, setCoords] = useState(
    hasInitial ? { lat: parsedLat, lng: parsedLng } : { lat: defaultCenter[1], lng: defaultCenter[0] }
  );
  const [hasPinned, setHasPinned] = useState(hasInitial);
  const [mapError, setMapError] = useState('');

  useEffect(() => {
    if (!open) return;
    const token = import.meta.env.VITE_MAPBOX_TOKEN;
    if (!token) {
      setMapError('Map token is not configured.');
      return;
    }
    setMapError('');

    const startCenter = hasInitial ? [parsedLng, parsedLat] : defaultCenter;
    setCoords({ lat: startCenter[1], lng: startCenter[0] });
    setHasPinned(hasInitial);

    mapboxgl.accessToken = token;
    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: startCenter,
      zoom: hasInitial ? 15 : 12
    });

    map.addControl(new mapboxgl.NavigationControl(), 'top-right');

    const marker = new mapboxgl.Marker({ color: '#00A8C6', draggable: true })
      .setLngLat(startCenter)
      .addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLngLat();
      setCoords({ lat: pos.lat, lng: pos.lng });
      setHasPinned(true);
    });

    map.on('click', (e) => {
      marker.setLngLat(e.lngLat);
      setCoords({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      setHasPinned(true);
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [open, city]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-[#1A1816]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF9F6] border border-[#1A1816]/12 rounded-[28px] max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-hero-display text-lg sm:text-xl font-extrabold text-[#1A1816] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#00A8C6]" />
              <span>Pin Venue Entrance</span>
            </h3>
            <p className="text-xs text-[#5C564E] mt-0.5">
              Click anywhere on the map or drag the pin to mark your venue location in {city}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#EFECE6] text-[#5C564E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mapError ? (
          <div className="h-72 rounded-2xl bg-[#EFECE6] flex items-center justify-center text-xs font-semibold text-[#5C564E]">
            {mapError}
          </div>
        ) : (
          <div
            ref={mapContainerRef}
            className="w-full h-72 sm:h-80 rounded-2xl overflow-hidden border border-[#1A1816]/10"
          />
        )}

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-xs font-semibold text-[#5C564E]">
            {hasPinned ? 'Location pinned on map' : 'Tap map or drag pin to set location'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm({
                  latitude: coords.lat.toFixed(6),
                  longitude: coords.lng.toFixed(6)
                });
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#1A1816] text-white text-xs font-bold cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-[#00A8C6]" />
              <span>Confirm Location</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
