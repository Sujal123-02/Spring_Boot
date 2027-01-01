import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus, MapPin, Maximize2, Minimize2, LocateFixed } from 'lucide-react';

const CITY_CENTERS = {
  Pune: [73.8567, 18.5204],
  Mumbai: [72.8777, 19.0760],
};

const PUNE_MUMBAI_BOUNDS = [
  [72.65, 18.15],
  [74.25, 19.45],
];
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || '';

const CATEGORY_SHORT_LABELS = {
  boardgames: 'Board Games',
  outdoors: 'Outdoors',
  photography: 'Photo Walk',
  crafts: 'Pottery',
  sports: 'Pickleball',
  food: 'Food & Walk',
  coffee: 'Coffee Walk',
  wellness: 'Yoga',
};

const getPinLabel = (exp) => {
  if (exp?.category && CATEGORY_SHORT_LABELS[exp.category]) {
    return CATEGORY_SHORT_LABELS[exp.category];
  }
  if (exp?.categoryLabel) {
    return exp.categoryLabel.split('&')[0].trim();
  }
  return 'Activity';
};

const getValidCoords = (exp) => {
  const lat = exp?.location?.coordinates?.lat;
  const lng = exp?.location?.coordinates?.lng;
  if (typeof lat === 'number' && typeof lng === 'number' && !Number.isNaN(lat) && !Number.isNaN(lng)) {
    return [lng, lat];
  }
  return null;
};

const getDistanceKm = (fromCoords, toCoords) => {
  if (!fromCoords || !toCoords) return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const [lng1, lat1] = fromCoords;
  const [lng2, lat2] = toCoords;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/**
 * Interactive Mapbox GL JS activity map with automatic user geolocation,
 * 3D street buildings, price-pill markers, and active experience preview card.
 */
export const ViewOnMap = ({
  experiences = [],
  onSelectExperience,
  selectedCity = 'All Cities',
  onCityChange,
  hoveredExperienceId = null,
  focusedExperienceId = null,
  onActivePinChange,
  isExpanded = false,
  onToggleExpand,
  className = ''
}) => {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const userMarkerRef = useRef(null);
  const popupRef = useRef(null);
  const onSelectRef = useRef(onSelectExperience);
  const lastFocusedIdRef = useRef(null);

  useEffect(() => {
    onSelectRef.current = onSelectExperience;
  }, [onSelectExperience]);

  const initialFocused = useMemo(
    () => (focusedExperienceId ? experiences.find((e) => e.id === focusedExperienceId) || null : null),
    // Only evaluate once for initial state; effect handles subsequent focus changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [activePin, setActivePin] = useState(initialFocused || experiences[0] || null);
  const [userCoords, setUserCoords] = useState(null);
  const [isLocating, setIsLocating] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [focusCity, setFocusCity] = useState(() => {
    const pickedCity = initialFocused?.location?.city;
    if (pickedCity === 'Mumbai' || pickedCity === 'Pune') return pickedCity;
    return selectedCity === 'Mumbai' || selectedCity === 'Pune' ? selectedCity : 'Pune';
  });

  useEffect(() => {
    if (selectedCity === 'Mumbai' || selectedCity === 'Pune') {
      setFocusCity(selectedCity);
    }
  }, [selectedCity]);

  const mappableExperiences = useMemo(
    () => experiences.filter((exp) => getValidCoords(exp) !== null),
    [experiences]
  );

  const mappableKey = useMemo(
    () => mappableExperiences.map((exp) => exp.id).join(','),
    [mappableExperiences]
  );

  // Keep activePin synced when filtered experiences change
  useEffect(() => {
    if (!experiences.length) {
      setActivePin(null);
      return;
    }
    if (!activePin || !experiences.some((e) => e.id === activePin.id)) {
      setActivePin(experiences[0]);
    }
  }, [experiences, activePin]);

  const fetchUserLocation = useCallback((flyToUser = false) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = [pos.coords.longitude, pos.coords.latitude];
        setUserCoords(coords);
        setIsLocating(false);
        if (flyToUser && mapRef.current) {
          mapRef.current.flyTo({
            center: coords,
            zoom: 13.5,
            pitch: 30,
            essential: true,
          });
        }
      },
      () => {
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  }, []);

  // Automatically fetch user location on mount
  useEffect(() => {
    fetchUserLocation(false);
  }, [fetchUserLocation]);

  // Initialize Mapbox map instance with 3D buildings
  useEffect(() => {
    if (!MAPBOX_TOKEN || !mapContainerRef.current || mapRef.current) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;
    const initialCoords =
      getValidCoords(initialFocused) ||
      getValidCoords(experiences[0]) ||
      CITY_CENTERS[focusCity] ||
      CITY_CENTERS.Pune;

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: initialCoords,
      zoom: initialFocused ? 13.5 : 12,
      pitch: initialFocused ? 30 : 20,
      maxBounds: PUNE_MUMBAI_BOUNDS,
      attributionControl: false,
    });

    map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'top-right');

    map.on('load', () => {
      setMapReady(true);
      const layers = map.getStyle()?.layers || [];
      const labelLayerId = layers.find(
        (layer) => layer.type === 'symbol' && layer.layout?.['text-field']
      )?.id;

      if (!map.getLayer('3d-buildings') && map.getSource('composite')) {
        map.addLayer(
          {
            id: '3d-buildings',
            source: 'composite',
            'source-layer': 'building',
            filter: ['==', 'extrude', 'true'],
            type: 'fill-extrusion',
            minzoom: 14,
            paint: {
              'fill-extrusion-color': '#E2DDD5',
              'fill-extrusion-height': ['get', 'height'],
              'fill-extrusion-base': ['get', 'min_height'],
              'fill-extrusion-opacity': 0.65,
            },
          },
          labelLayerId
        );
      }
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      popupRef.current?.remove();
      popupRef.current = null;
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Render pulsing "You are here" marker when user location is available
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userCoords) return;

    userMarkerRef.current?.remove();

    const el = document.createElement('div');
    el.className = 'relative flex items-center justify-center w-6 h-6';
    el.title = 'Your current location';
    el.innerHTML = `
      <span class="absolute inline-flex h-full w-full rounded-full bg-[#00A8C6] opacity-35 animate-ping"></span>
      <span class="relative inline-flex rounded-full h-3.5 w-3.5 bg-[#00A8C6] border-2 border-white shadow-md"></span>
    `;

    userMarkerRef.current = new mapboxgl.Marker({ element: el, anchor: 'center' })
      .setLngLat(userCoords)
      .addTo(map);
  }, [userCoords]);

  const showPopupForExperience = useCallback(
    (exp, coords) => {
      const map = mapRef.current;
      if (!map || !exp || !coords) return;

      popupRef.current?.remove();
      // On narrow mobile screens, use the crisp bottom preview card instead of a duplicate popup overlapping top controls.
      if (typeof window !== 'undefined' && window.innerWidth < 640) return;

      const distanceKm = userCoords ? getDistanceKm(userCoords, coords) : null;
      const popupEl = document.createElement('div');
      popupEl.className = 'w-[292px] bg-white rounded-[20px] p-3 shadow-xl border border-[#EFECE6] text-left font-sans';

      const imgSrc = exp.images?.[0] || '';
      const categoryText = exp.categoryLabel || 'Weekend Activity';
      const venueText = exp.location?.venueName || 'Pune';
      const taglineText = exp.tagline || '';

      popupEl.innerHTML = `
        <div class="flex items-start gap-2.5">
          <img src="${imgSrc}" alt="" class="w-14 h-14 rounded-[12px] object-cover shrink-0 bg-[#EFECE6]" />
          <div class="min-w-0 flex-1">
            <span class="block text-[10px] font-bold uppercase tracking-wider text-[#007F96] leading-tight"></span>
            <h4 class="font-bold text-xs text-[#1A1816] leading-snug line-clamp-2 mt-0.5"></h4>
          </div>
        </div>
        <p class="text-[11px] text-[#5C564E] leading-relaxed line-clamp-2 mt-2"></p>
        <div class="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-[#EFECE6]">
          <div class="text-[11px] text-[#5C564E] leading-tight">
            <span class="font-bold text-[#1A1816]">₹${exp.price}</span> · ${exp.duration || ''}${distanceKm !== null ? `<span class="block text-[10px] text-[#7A7267]">${distanceKm.toFixed(1)} km away</span>` : ''}
          </div>
          <button type="button" class="popup-view-btn px-3 py-1.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white font-bold text-[11px] transition-colors shrink-0 cursor-pointer">
            View Pass →
          </button>
        </div>
      `;

      popupEl.querySelector('span').textContent = `${categoryText} • ${venueText}`;
      popupEl.querySelector('h4').textContent = exp.title || '';
      popupEl.querySelector('p').textContent = taglineText;

      const viewBtn = popupEl.querySelector('.popup-view-btn');
      viewBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectRef.current?.(exp);
      });

      popupRef.current = new mapboxgl.Popup({
        offset: 22,
        closeButton: true,
        closeOnClick: false,
        focusAfterOpen: false,
        maxWidth: '308px',
      })
        .setLngLat(coords)
        .setDOMContent(popupEl)
        .addTo(map);

      const popupContainer = popupRef.current.getElement();
      if (popupContainer) {
        popupContainer.style.zIndex = '40';
      }
    },
    [userCoords]
  );

  // Sync activity markers whenever experiences or activePin changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    mappableExperiences.forEach((exp) => {
      const coords = getValidCoords(exp);
      if (!coords) return;

      const isActive = activePin?.id === exp.id || focusedExperienceId === exp.id;
      const isHovered = hoveredExperienceId === exp.id;
      const pinLabel = getPinLabel(exp);
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `px-2.5 py-1 rounded-full font-bold text-[10.5px] flex items-center gap-1 shadow-md border-2 border-white transition-all duration-200 cursor-pointer whitespace-nowrap ${
        isActive || isHovered
          ? 'bg-[#00A8C6] text-white scale-110 ring-4 ring-[#00A8C6]/30'
          : 'bg-[#1A1816] text-white hover:bg-[#2C2825] hover:scale-105'
      }`;
      el.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="opacity-85 shrink-0"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><span class="pin-text"></span>`;
      el.querySelector('.pin-text').textContent = `${pinLabel} · ₹${exp.price}`;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        setActivePin(exp);
        onActivePinChange?.(exp);
        showPopupForExperience(exp, coords);
        map.flyTo({
          center: coords,
          zoom: Math.max(map.getZoom(), 13.5),
          pitch: 30,
          essential: true,
        });
      });

      const marker = new mapboxgl.Marker({ element: el, anchor: 'center' })
        .setLngLat(coords)
        .addTo(map);

      const markerEl = marker.getElement();
      if (markerEl) {
        markerEl.style.zIndex = isHovered ? '20' : isActive ? '10' : '1';
      }

      markersRef.current.push(marker);
    });
  }, [mappableExperiences, activePin, focusedExperienceId, hoveredExperienceId, onActivePinChange, showPopupForExperience]);

  const focusedExperience = mappableExperiences.find(exp => exp.id === focusedExperienceId);
  // A specific pick takes priority over the default city-wide camera (including on initial mount).
  useEffect(() => {
    if (!focusedExperience || !mapRef.current) {
      lastFocusedIdRef.current = null;
      return;
    }
    if (!mapReady) return;
    if (lastFocusedIdRef.current === focusedExperienceId) return;

    const coords = getValidCoords(focusedExperience);
    lastFocusedIdRef.current = focusedExperienceId;
    setActivePin(focusedExperience);
    const city = focusedExperience.location?.city;
    if (city === 'Pune' || city === 'Mumbai') setFocusCity(city);
    showPopupForExperience(focusedExperience, coords);
    mapRef.current.flyTo({
      center: coords,
      zoom: 13.5,
      pitch: 30,
      duration: 850,
    });
  }, [focusedExperienceId, focusedExperience, mapReady, showPopupForExperience]);

  // Fit bounds when the list of mappable experiences, city filter, or expand state changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || focusedExperience) return;

    if (selectedCity === 'Mumbai') {
      const mumbaiExps = mappableExperiences.filter(
        (exp) => exp?.location?.city?.toLowerCase() === 'mumbai'
      );
      if (mumbaiExps.length === 0) {
        map.flyTo({ center: CITY_CENTERS.Mumbai, zoom: 11.8, essential: true });
        return;
      }
    }

    if (mappableExperiences.length === 0) return;

    if (mappableExperiences.length === 1) {
      const coords = getValidCoords(mappableExperiences[0]);
      if (coords) {
        map.flyTo({ center: coords, zoom: 13.5, essential: true });
      }
      return;
    }

    const cityCenter = CITY_CENTERS[focusCity] || CITY_CENTERS.Pune;
    const cityExperiences = mappableExperiences.filter((exp) => {
      const coords = getValidCoords(exp);
      if (!coords) return false;
      const dist = getDistanceKm(cityCenter, coords);
      return dist !== null && dist <= 20;
    });

    if (cityExperiences.length === 0) {
      map.flyTo({ center: cityCenter, zoom: 11.8, essential: true });
      return;
    }

    const targetExperiences = cityExperiences.length >= 2 ? cityExperiences : mappableExperiences;

    const bounds = new mapboxgl.LngLatBounds();
    targetExperiences.forEach((exp) => {
      const coords = getValidCoords(exp);
      if (coords) bounds.extend(coords);
    });

    map.fitBounds(bounds, {
      padding: { top: 88, bottom: 150, left: 68, right: 68 },
      maxZoom: 13.0,
      duration: 600,
    });
  }, [mappableKey, isExpanded, selectedCity, focusCity, focusedExperience, mapReady]);

  const handleCitySwitch = (city) => {
    setFocusCity(city);
    lastFocusedIdRef.current = null;
    popupRef.current?.remove();
    onActivePinChange?.(null);
    onCityChange?.(city);

    const map = mapRef.current;
    if (!map) return;

    const cityExps = mappableExperiences.filter((exp) => {
      const coords = getValidCoords(exp);
      if (!coords) return false;
      const dist = getDistanceKm(CITY_CENTERS[city], coords);
      return dist !== null && dist <= 20;
    });

    if (cityExps.length >= 1) {
      setActivePin(cityExps[0]);
    }

    if (cityExps.length >= 2) {
      const bounds = new mapboxgl.LngLatBounds();
      cityExps.forEach((exp) => {
        const coords = getValidCoords(exp);
        if (coords) bounds.extend(coords);
      });
      map.fitBounds(bounds, {
        padding: { top: 80, bottom: 145, left: 76, right: 76 },
        maxZoom: 12.6,
        duration: 650,
      });
    } else if (cityExps.length === 1) {
      const coords = getValidCoords(cityExps[0]);
      if (coords) map.flyTo({ center: coords, zoom: 13.2, essential: true });
    } else {
      map.flyTo({ center: CITY_CENTERS[city], zoom: 11.8, essential: true });
    }
  };

  const activeDistanceKm = useMemo(() => {
    if (!userCoords || !activePin) return null;
    const expCoords = getValidCoords(activePin);
    return getDistanceKm(userCoords, expCoords);
  }, [userCoords, activePin]);

  return (
    <div className={`relative ${isExpanded ? 'h-[calc(100vh-190px)] min-h-[540px]' : 'h-[560px] lg:h-[calc(100vh-108px)] min-h-[540px]'} bg-[#EFECE6] rounded-[32px] overflow-hidden flex flex-col justify-between p-4 select-none transition-all duration-300 ${className}`}>
      {/* Mapbox Canvas */}
      {MAPBOX_TOKEN ? (
        <div ref={mapContainerRef} className="absolute inset-0 w-full h-full" />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#EFECE6]">
          <div className="w-11 h-11 rounded-full bg-white flex items-center justify-center mb-3 shadow-sm">
            <MapPin className="w-5 h-5 text-[#00A8C6]" />
          </div>
          <p className="text-sm font-bold text-[#1A1816] mb-1">Mapbox token required</p>
          <p className="text-xs text-[#5C564E] max-w-[260px]">
            Add <code className="px-1.5 py-0.5 rounded bg-white text-[#1A1816] font-mono">VITE_MAPBOX_TOKEN</code> to your <code className="px-1.5 py-0.5 rounded bg-white text-[#1A1816] font-mono">.env</code> file and restart the dev server.
          </p>
        </div>
      )}

      {/* Map Header Status & Quick City Switcher */}
      <div className="flex items-center justify-between gap-2 z-10 pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto flex-wrap">
          <div className="px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-sm text-xs font-bold text-[#1A1816] hidden sm:flex items-center gap-2 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-[#00A8C6]" />
            <span>
              {selectedCity === 'Mumbai' || selectedCity === 'Pune'
                ? `${selectedCity} Live Map`
                : 'Pune & Mumbai Live Map'}
            </span>
          </div>

          <div className="flex items-center bg-white/95 backdrop-blur-sm p-0.5 rounded-full shadow-sm">
            {['Pune', 'Mumbai'].map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => handleCitySwitch(city)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                  focusCity === city
                    ? 'bg-[#1A1816] text-white'
                    : 'text-[#5C564E] hover:text-[#1A1816]'
                }`}
              >
                {city}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1 bg-white/95 backdrop-blur-sm p-1 rounded-full shadow-sm pointer-events-auto mr-8">
          <button
            type="button"
            onClick={() => fetchUserLocation(true)}
            disabled={!MAPBOX_TOKEN}
            className={`w-7 h-7 flex items-center justify-center rounded-full hover:bg-[#EFECE6] transition-colors disabled:opacity-40 ${
              userCoords ? 'text-[#00A8C6]' : 'text-[#1A1816]'
            } ${isLocating ? 'animate-pulse' : ''}`}
            aria-label="Center on my location"
            title="Center on my location"
          >
            <LocateFixed className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
            disabled={!MAPBOX_TOKEN}
            className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-[#EFECE6] text-[#1A1816] transition-colors disabled:opacity-40"
            aria-label="Zoom in"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut({ duration: 250 })}
            disabled={!MAPBOX_TOKEN}
            className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-[#EFECE6] text-[#1A1816] transition-colors disabled:opacity-40"
            aria-label="Zoom out"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-[#EFECE6] text-[#1A1816] transition-colors"
              aria-label={isExpanded ? 'Collapse map' : 'Expand map'}
              title={isExpanded ? 'Split view' : 'Full map view'}
            >
              {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Active Pin Preview Card (Pop-up at bottom) */}
      <AnimatePresence>
        {activePin && (
          <motion.div
            key={activePin.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            className="z-10 bg-white/95 backdrop-blur-md p-3.5 rounded-[24px] flex items-center justify-between gap-3 shadow-lg"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={activePin.images[0]}
                alt={activePin.title}
                className="hidden sm:block w-12 h-12 rounded-[14px] object-cover shrink-0"
              />
              <div className="text-left">
                <span className="text-[10px] font-bold text-[#00A8C6] uppercase block">
                  {activePin.location?.venueName}
                </span>
                <h4 className="font-bold text-xs text-[#1A1816] line-clamp-1 max-w-[180px] sm:max-w-[220px]">
                  {activePin.title}
                </h4>
                <span className="text-[11px] text-[#5C564E] flex flex-wrap items-center gap-x-1">
                  <span className="whitespace-nowrap">₹{activePin.price} • {activePin.duration}</span>
                  {activeDistanceKm !== null && (
                    <span className="whitespace-nowrap">• {activeDistanceKm.toFixed(1)} km away</span>
                  )}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectExperience?.(activePin)}
              className="px-4 py-2 rounded-full bg-[#1A1816] text-white font-bold text-xs hover:bg-[#2C2825] transition-colors shrink-0"
            >
              View Pass →
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ViewOnMap;
