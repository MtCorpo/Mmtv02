import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Map3D,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Box,
  Compass,
  Crosshair,
  Eye,
  Gamepad2,
  Layers,
  MapPin,
  Minus,
  Navigation,
  Orbit,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import type { CityId, GameEngineStyle, TravelMode } from '../../types';
import { ENGINE_PRESETS } from '../city/engineProfiles';

type EngineMode = 'satellite' | '3d' | 'streetview';

interface HubLocation {
  cityId: CityId;
  label: string;
  subtitle: string;
  lat: number;
  lng: number;
}

const GIG_HUBS: HubLocation[] = [
  { cityId: 'olkusz', label: 'Olkusz · Rynek', subtitle: 'Polska · Plac i fontanna', lat: 50.2788, lng: 19.5608 },
  { cityId: 'new-york', label: 'Nowy Jork', subtitle: 'USA · Times Square', lat: 40.758, lng: -73.9855 },
  { cityId: 'berlin', label: 'Berlin', subtitle: 'Niemcy · Alexanderplatz', lat: 52.5219, lng: 13.4132 },
  { cityId: 'madrid', label: 'Madryt', subtitle: 'Hiszpania · Gran Vía', lat: 40.4203, lng: -3.7058 },
];

interface LiveWorldMapProps {
  selectedCityId: CityId;
  travelMode: TravelMode;
  engineStyle?: GameEngineStyle;
  touchMoveRef: React.MutableRefObject<{ x: number; z: number }>;
  externalTarget?: { lat: number; lng: number; name: string; subtitle: string; seq: number } | null;
  onEnterGigCity: (cityId: CityId) => void;
  onExplorePlace: (placeName: string) => void;
  onCollectCoin: (pts: number, isSky: boolean) => void;
  onMovingChange?: (moving: boolean) => void;
  onEngineModeChange?: (gtaActive: boolean) => void;
}

interface StarNode {
  id: number;
  lat: number;
  lng: number;
  isSky: boolean;
  pts: number;
}

interface HudTelemetry {
  lat: number;
  lng: number;
  speedKmh: number;
  zoom: number;
  headingDeg: number;
}

const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];
const STAR_COUNT = 9;
const TRAIL_COUNT = 12;

function isQuotaError(err: unknown): boolean {
  const text = err instanceof Error ? err.message : String(err);
  return /429|RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|OverQuotaMapError|QuotaExceededError/i.test(text);
}

function hasHardwareWebGL2(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** Web Mercator projection helpers for 60 FPS overlay star projection */
function latLngToWorldPx(lat: number, lng: number, zoom: number): { wx: number; wy: number } {
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const sinLat = Math.sin((clampedLat * Math.PI) / 180);
  const scale = 256 * Math.pow(2, zoom);
  const wx = ((lng + 180) / 360) * scale;
  const wy = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { wx, wy };
}

function moveLatLngByMeters(
  lat: number,
  lng: number,
  eastMeters: number,
  northMeters: number,
): { lat: number; lng: number } {
  const dLat = northMeters / 111320;
  const cosLat = Math.max(0.15, Math.cos((lat * Math.PI) / 180));
  const dLng = eastMeters / (111320 * cosLat);
  const nextLat = Math.max(-82, Math.min(82, lat + dLat));
  let nextLng = lng + dLng;
  if (nextLng > 180) nextLng -= 360;
  if (nextLng < -180) nextLng += 360;
  return { lat: nextLat, lng: nextLng };
}

function metersPerPixel(lat: number, zoom: number): number {
  return (156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom);
}

function spawnStarAround(id: number, centerLat: number, centerLng: number, zoom: number): StarNode {
  const mpp = Math.max(0.1, metersPerPixel(centerLat, zoom));
  const minR = 85 * mpp;
  const maxR = 260 * mpp;
  const radius = minR + Math.random() * (maxR - minR);
  const angle = Math.random() * Math.PI * 2;
  const pos = moveLatLngByMeters(centerLat, centerLng, Math.cos(angle) * radius, Math.sin(angle) * radius);
  const isSky = Math.random() > 0.62;
  return {
    id,
    lat: pos.lat,
    lng: pos.lng,
    isSky,
    pts: isSky ? 30 : 20,
  };
}

let sharedAudioCtx: AudioContext | null = null;
function playCollectChime(isSky: boolean) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    const now = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.type = isSky ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isSky ? 660 : 520, now);
    osc.frequency.exponentialRampToValueAtTime(isSky ? 1180 : 880, now + 0.14);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  } catch {
    // Audio unavailable in restricted environments
  }
}

/** Imperatively mounted modern PlaceAutocompleteElement (CF8 safe) */
const WorldPlaceSearch: React.FC<{
  onPlaceChosen: (pos: { lat: number; lng: number; name: string; address: string }) => void;
}> = ({ onPlaceChosen }) => {
  const placesLib = useMapsLibrary('places');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onPlaceChosenRef = useRef(onPlaceChosen);

  useEffect(() => {
    onPlaceChosenRef.current = onPlaceChosen;
  }, [onPlaceChosen]);

  useEffect(() => {
    const container = containerRef.current;
    if (!placesLib || !container) return;

    const autocomplete = new placesLib.PlaceAutocompleteElement();
    autocomplete.style.width = '100%';
    autocomplete.style.colorScheme = 'dark';
    container.innerHTML = '';
    container.appendChild(autocomplete);

    const handleSelect = (e: Event) => {
      const event = e as google.maps.places.PlacePredictionSelectEvent;
      const pred = event.placePrediction;
      if (!pred) return;
      const place = pred.toPlace();
      place
        .fetchFields({
          fields: ['location', 'viewport', 'displayName', 'formattedAddress'],
        })
        .then(() => {
          if (!place.location) return;
          onPlaceChosenRef.current({
            lat: place.location.lat(),
            lng: place.location.lng(),
            name: place.displayName || 'Wybrane miejsce',
            address: place.formattedAddress || '',
          });
        })
        .catch((err: unknown) => {
          console.error('Place fetchFields failed:', err);
          if (isQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
        });
    };

    autocomplete.addEventListener('gmp-select', handleSelect);
    return () => {
      autocomplete.removeEventListener('gmp-select', handleSelect);
      if (container) container.innerHTML = '';
    };
  }, [placesLib]);

  return (
    <div className="flex w-full items-center gap-2 rounded-xl border border-emerald-100 bg-white/95 px-2.5 py-1 shadow-xl">
      <Search className="h-4 w-4 shrink-0 text-emerald-700" />
      <div ref={containerRef} className="min-w-0 flex-1" />
    </div>
  );
};

/** Keeps the 2D/Satellite Google Map camera synchronized when a user picks a hub or searches */
const SatelliteCameraSync: React.FC<{
  target: { lat: number; lng: number; zoom: number; seq: number };
  tiltDeg: number;
  zoomControlRef: React.MutableRefObject<((delta: number) => void) | null>;
}> = ({ target, tiltDeg, zoomControlRef }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    zoomControlRef.current = (delta: number) => {
      const curr = map.getZoom() ?? 17;
      map.setZoom(Math.max(3, Math.min(20, curr + delta)));
    };
    return () => {
      zoomControlRef.current = null;
    };
  }, [map, zoomControlRef]);

  useEffect(() => {
    if (!map) return;
    if (typeof map.moveCamera === 'function') {
      map.moveCamera({ center: { lat: target.lat, lng: target.lng }, zoom: target.zoom, tilt: tiltDeg });
    } else {
      map.panTo({ lat: target.lat, lng: target.lng });
      map.setZoom(target.zoom);
    }
  }, [map, target.lat, target.lng, target.zoom, target.seq, tiltDeg]);

  return null;
};

/**
 * GTA 1–style overhead playable controller mounted inside <GoogleMap>.
 * Runs at 60 FPS using refs & direct DOM transforms so panning across the entire planet is silky smooth.
 */
const GtaWorldController: React.FC<{
  enabled: boolean;
  travelMode: TravelMode;
  target: { lat: number; lng: number; zoom: number; seq: number };
  touchMoveRef: React.MutableRefObject<{ x: number; z: number }>;
  livePosRef: React.MutableRefObject<{ lat: number; lng: number; zoom: number }>;
  onCollectCoin: (pts: number, isSky: boolean) => void;
  onMovingChange?: (moving: boolean) => void;
  onTelemetry: (t: HudTelemetry) => void;
}> = ({
  enabled,
  travelMode,
  target,
  touchMoveRef,
  livePosRef,
  onCollectCoin,
  onMovingChange,
  onTelemetry,
}) => {
  const map = useMap();
  const keysRef = useRef<Set<string>>(new Set());
  const travelModeRef = useRef<TravelMode>(travelMode);
  const onCollectRef = useRef(onCollectCoin);
  const onMovingRef = useRef(onMovingChange);
  const onTelemetryRef = useRef(onTelemetry);
  const waypointRef = useRef<{ lat: number; lng: number } | null>(null);
  const isUserDraggingRef = useRef(false);
  const wasMovingRef = useRef(false);

  // Direct DOM refs for zero-React-render 60 FPS motion
  const playerWrapRef = useRef<HTMLDivElement | null>(null);
  const playerInnerRef = useRef<HTMLDivElement | null>(null);
  const radarRingRef = useRef<HTMLDivElement | null>(null);
  const waypointDomRef = useRef<HTMLDivElement | null>(null);
  const starDomRefs = useRef<(HTMLDivElement | null)[]>([]);
  const trailDomRefs = useRef<(HTMLDivElement | null)[]>([]);
  const burstDomRef = useRef<HTMLDivElement | null>(null);
  const trailPoolRef = useRef<{ lat: number; lng: number; life: number; color: string; size: number }[]>(
    Array.from({ length: TRAIL_COUNT }, () => ({ lat: target.lat, lng: target.lng, life: 0, color: '#38bdf8', size: 8 })),
  );
  const trailCursorRef = useRef(0);
  const trailTimerRef = useRef(0);
  const burstTimerRef = useRef(0);
  const starsRef = useRef<StarNode[]>(
    Array.from({ length: STAR_COUNT }, (_, i) => spawnStarAround(i, target.lat, target.lng, target.zoom)),
  );
  const stateRef = useRef({
    lat: target.lat,
    lng: target.lng,
    vx: 0, // screen east velocity (-1..1 normalized)
    vy: 0, // screen south velocity (-1..1 normalized)
    headingDeg: 0,
    stepPhase: 0,
    lastSeq: target.seq,
    lastHudTime: 0,
    lastZoomForStars: target.zoom,
  });

  useEffect(() => {
    travelModeRef.current = travelMode;
  }, [travelMode]);
  useEffect(() => {
    onCollectRef.current = onCollectCoin;
  }, [onCollectCoin]);
  useEffect(() => {
    onMovingRef.current = onMovingChange;
  }, [onMovingChange]);
  useEffect(() => {
    onTelemetryRef.current = onTelemetry;
  }, [onTelemetry]);

  // Sync position when user searches a place or picks a hub from the bar / Globe
  useEffect(() => {
    if (stateRef.current.lastSeq === target.seq) return;
    stateRef.current.lastSeq = target.seq;
    stateRef.current.lat = target.lat;
    stateRef.current.lng = target.lng;
    stateRef.current.vx = 0;
    stateRef.current.vy = 0;
    stateRef.current.lastZoomForStars = target.zoom;
    waypointRef.current = null;
    livePosRef.current = { lat: target.lat, lng: target.lng, zoom: target.zoom };
    starsRef.current = Array.from({ length: STAR_COUNT }, (_, i) =>
      spawnStarAround(i, target.lat, target.lng, target.zoom),
    );
  }, [target.lat, target.lng, target.zoom, target.seq, livePosRef]);

  // Listen to manual map drag & click-to-walk/drive waypoint
  useEffect(() => {
    if (!map || !enabled) return;

    const dragStartListener = map.addListener('dragstart', () => {
      isUserDraggingRef.current = true;
      waypointRef.current = null;
    });
    const dragEndListener = map.addListener('dragend', () => {
      isUserDraggingRef.current = false;
      const c = map.getCenter();
      if (c) {
        stateRef.current.lat = c.lat();
        stateRef.current.lng = c.lng();
        livePosRef.current.lat = c.lat();
        livePosRef.current.lng = c.lng();
      }
    });
    const idleListener = map.addListener('idle', () => {
      const z = map.getZoom();
      if (typeof z === 'number') {
        livePosRef.current.zoom = z;
        // Re-scatter stars comfortably if user zoomed way in or out
        if (Math.abs(z - stateRef.current.lastZoomForStars) >= 2.1) {
          stateRef.current.lastZoomForStars = z;
          starsRef.current = Array.from({ length: STAR_COUNT }, (_, i) =>
            spawnStarAround(i, stateRef.current.lat, stateRef.current.lng, z),
          );
        }
      }
    });
    const clickListener = map.addListener('click', (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;
      waypointRef.current = { lat: e.latLng.lat(), lng: e.latLng.lng() };
    });

    return () => {
      dragStartListener.remove();
      dragEndListener.remove();
      idleListener.remove();
      clickListener.remove();
    };
  }, [map, enabled, livePosRef]);

  // Keyboard listeners (WASD + Arrows) with window blur cleanup
  useEffect(() => {
    if (!enabled) return;
    const isTyping = (targetEl: EventTarget | null) => {
      if (!(targetEl instanceof HTMLElement)) return false;
      const tag = targetEl.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || targetEl.isContentEditable;
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
        if (k.startsWith('arrow')) e.preventDefault();
        keysRef.current.add(k);
        waypointRef.current = null;
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    const handleBlur = () => {
      keysRef.current.clear();
    };
    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      keysRef.current.clear();
    };
  }, [enabled]);

  // Main 60 FPS GTA 1 Arcade Game Loop
  useEffect(() => {
    if (!map || !enabled) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;
      const mode = travelModeRef.current;
      const zoom = map.getZoom() ?? 17;
      livePosRef.current.zoom = zoom;

      // 1) Read keyboard + joystick input
      let ix = 0;
      let iy = 0;
      const keys = keysRef.current;
      if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
      if (keys.has('d') || keys.has('arrowright')) ix += 1;
      if (keys.has('w') || keys.has('arrowup')) iy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) iy += 1;

      const joy = touchMoveRef.current;
      if (Math.hypot(joy.x, joy.z) > 0.08) {
        ix += joy.x;
        iy += joy.z;
        waypointRef.current = null;
      }

      // 2) Or follow click-to-move waypoint smoothly
      const wp = waypointRef.current;
      if (ix === 0 && iy === 0 && wp) {
        const cW = latLngToWorldPx(s.lat, s.lng, zoom);
        const wW = latLngToWorldPx(wp.lat, wp.lng, zoom);
        const dx = wW.wx - cW.wx;
        const dy = wW.wy - cW.wy;
        const distPx = Math.hypot(dx, dy);
        if (distPx < 14) {
          waypointRef.current = null;
        } else {
          ix = dx / distPx;
          iy = dy / distPx;
        }
      }

      const inputMag = Math.hypot(ix, iy);
      if (inputMag > 1) {
        ix /= inputMag;
        iy /= inputMag;
      }

      // 3) Smooth GTA-style inertia (tight on walk/run, slight fun drift on car, sweeping on jet)
      const accel = mode === 'drive' ? 5.2 : mode === 'fly' ? 4.4 : 14;
      const blend = 1 - Math.exp(-accel * dt);
      s.vx += (ix - s.vx) * blend;
      s.vy += (iy - s.vy) * blend;

      const velMag = Math.hypot(s.vx, s.vy);
      if (velMag < 0.01 && inputMag === 0) {
        s.vx = 0;
        s.vy = 0;
      }

      const moving = velMag > 0.03;
      if (moving !== wasMovingRef.current) {
        wasMovingRef.current = moving;
        onMovingRef.current?.(moving);
      }

      // 4) Zoom-adaptive screen pixels/sec converted cleanly to real GPS meters
      const basePxPerSec =
        mode === 'walk' ? 115 : mode === 'run' ? 210 : mode === 'drive' ? 350 : 490;
      const mpp = metersPerPixel(s.lat, zoom);
      const speedPxPerSec = velMag * basePxPerSec;
      const speedMps = speedPxPerSec * mpp;

      if (moving && !isUserDraggingRef.current) {
        const eastM = s.vx * basePxPerSec * mpp * dt;
        const northM = -s.vy * basePxPerSec * mpp * dt;
        const nextPos = moveLatLngByMeters(s.lat, s.lng, eastM, northM);
        s.lat = nextPos.lat;
        s.lng = nextPos.lng;
        livePosRef.current.lat = nextPos.lat;
        livePosRef.current.lng = nextPos.lng;

        // Smooth heading angle (0 deg = facing North/Up)
        const targetDeg = (Math.atan2(s.vx, -s.vy) * 180) / Math.PI;
        let diff = targetDeg - s.headingDeg;
        while (diff > 180) diff -= 360;
        while (diff < -180) diff += 360;
        s.headingDeg += diff * Math.min(1, dt * (mode === 'drive' ? 9 : 14));
        s.stepPhase += dt * (mode === 'run' ? 16 : 10) * Math.max(0.4, velMag);

        if (typeof map.moveCamera === 'function') {
          map.moveCamera({ center: { lat: s.lat, lng: s.lng } });
        } else {
          map.setCenter({ lat: s.lat, lng: s.lng });
        }

        // Spawn trail dots (drift smoke on car, plasma exhaust on jet, subtle dust on run)
        trailTimerRef.current += dt;
        const interval = mode === 'fly' ? 0.035 : mode === 'drive' ? 0.04 : 0.09;
        if ((mode === 'drive' || mode === 'fly' || mode === 'run') && trailTimerRef.current >= interval) {
          trailTimerRef.current = 0;
          const idx = trailCursorRef.current % TRAIL_COUNT;
          trailCursorRef.current += 1;
          const backPx = mode === 'drive' ? 22 : mode === 'fly' ? 26 : 12;
          const rad = (s.headingDeg * Math.PI) / 180;
          const off = moveLatLngByMeters(
            s.lat,
            s.lng,
            -Math.sin(rad) * backPx * mpp,
            -Math.cos(rad) * backPx * mpp,
          );
          trailPoolRef.current[idx] = {
            lat: off.lat,
            lng: off.lng,
            life: 1,
            color:
              mode === 'fly'
                ? 'rgba(34,211,238,0.75)'
                : mode === 'drive'
                  ? 'rgba(226,232,240,0.48)'
                  : 'rgba(251,191,36,0.45)',
            size: mode === 'fly' ? 12 : mode === 'drive' ? 11 : 7,
          };
        }
      }

      // 5) Update player DOM transform directly (zero React re-renders)
      if (playerInnerRef.current) {
        const bounce = moving && (mode === 'walk' || mode === 'run') ? Math.sin(s.stepPhase) * 2.4 : 0;
        const scale = mode === 'fly' ? 1.12 : 1;
        playerInnerRef.current.style.transform = `translate3d(0, ${bounce}px, 0) rotate(${s.headingDeg.toFixed(1)}deg) scale(${scale})`;
      }
      if (radarRingRef.current) {
        const pulse = 1 + (moving ? Math.sin(now * 0.008) * 0.06 : Math.sin(now * 0.003) * 0.04);
        radarRingRef.current.style.transform = `translate(-50%, -50%) scale(${pulse.toFixed(3)})`;
      }

      // 6) Project trail particles
      const centerW = latLngToWorldPx(s.lat, s.lng, zoom);
      for (let i = 0; i < TRAIL_COUNT; i++) {
        const p = trailPoolRef.current[i];
        const el = trailDomRefs.current[i];
        if (!el) continue;
        if (p.life <= 0) {
          el.style.opacity = '0';
          continue;
        }
        p.life = Math.max(0, p.life - dt * 1.9);
        const pw = latLngToWorldPx(p.lat, p.lng, zoom);
        const dx = pw.wx - centerW.wx;
        const dy = pw.wy - centerW.wy;
        const sc = 0.55 + (1 - p.life) * 1.15;
        el.style.opacity = (p.life * 0.85).toFixed(2);
        el.style.backgroundColor = p.color;
        el.style.width = `${p.size}px`;
        el.style.height = `${p.size}px`;
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${sc.toFixed(2)})`;
      }

      // 7) Project waypoint marker if set
      if (waypointDomRef.current) {
        if (waypointRef.current) {
          const wpW = latLngToWorldPx(waypointRef.current.lat, waypointRef.current.lng, zoom);
          const dx = wpW.wx - centerW.wx;
          const dy = wpW.wy - centerW.wy;
          waypointDomRef.current.style.opacity = '1';
          waypointDomRef.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) translate(-50%, -50%)`;
        } else {
          waypointDomRef.current.style.opacity = '0';
        }
      }

      // 8) Project collectible golden stars & detect pickup
      const stars = starsRef.current;
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const el = starDomRefs.current[i];
        const stW = latLngToWorldPx(st.lat, st.lng, zoom);
        const dx = stW.wx - centerW.wx;
        const dy = stW.wy - centerW.wy;
        const distPx = Math.hypot(dx, dy);

        // Respawn distant stars if player zoomed/teleported far past them
        if (distPx > 950) {
          stars[i] = spawnStarAround(st.id, s.lat, s.lng, zoom);
          continue;
        }

        // Collect star when avatar/car/jet passes over it
        const pickupRadius = mode === 'fly' ? 42 : mode === 'drive' ? 38 : 32;
        if (distPx < pickupRadius) {
          playCollectChime(st.isSky);
          onCollectRef.current(st.pts, st.isSky);
          burstTimerRef.current = 0.45;
          if (burstDomRef.current) {
            burstDomRef.current.textContent = `+${st.pts} pkt`;
          }
          stars[i] = spawnStarAround(st.id, s.lat, s.lng, zoom);
          continue;
        }

        if (el) {
          const bob = Math.sin(now * 0.005 + i) * 3.5;
          const inView = Math.abs(dx) < window.innerWidth * 0.6 && Math.abs(dy) < window.innerHeight * 0.6;
          el.style.opacity = inView ? '1' : '0';
          el.style.transform = `translate3d(${dx.toFixed(1)}px, ${(dy + bob).toFixed(1)}px, 0) translate(-50%, -50%)`;
          const badge = el.firstElementChild as HTMLElement | null;
          if (badge) {
            badge.style.backgroundColor = st.isSky ? 'rgba(6,182,212,0.88)' : 'rgba(245,158,11,0.92)';
            badge.style.borderColor = st.isSky ? '#a5f3fc' : '#fde68a';
          }
          const lbl = el.lastElementChild as HTMLElement | null;
          if (lbl && lbl.textContent !== `+${st.pts}`) {
            lbl.textContent = `+${st.pts}`;
          }
        }
      }

      if (burstDomRef.current) {
        if (burstTimerRef.current > 0) {
          burstTimerRef.current = Math.max(0, burstTimerRef.current - dt);
          const prog = 1 - burstTimerRef.current / 0.45;
          burstDomRef.current.style.opacity = (1 - prog).toFixed(2);
          burstDomRef.current.style.transform = `translate(-50%, ${(-44 - prog * 36).toFixed(1)}px)`;
        } else {
          burstDomRef.current.style.opacity = '0';
        }
      }

      // 9) Throttled telemetry update (~7 Hz) for coordinates & speed pill
      if (now - s.lastHudTime > 140) {
        s.lastHudTime = now;
        // Present intuitive arcade speed (realistic street km/h when zoomed in, super-sonic when zoomed out flying!)
        const rawKmh = speedMps * 3.6;
        const displayKmh = moving
          ? mode === 'walk'
            ? Math.min(8, Math.max(3, rawKmh * 0.12))
            : mode === 'run'
              ? Math.min(22, Math.max(10, rawKmh * 0.15))
              : mode === 'drive'
                ? Math.min(280, Math.max(18, rawKmh * 0.28))
                : Math.max(220, rawKmh * 0.45)
          : 0;
        onTelemetryRef.current({
          lat: s.lat,
          lng: s.lng,
          speedKmh: Math.round(displayKmh),
          zoom,
          headingDeg: ((Math.round(s.headingDeg) % 360) + 360) % 360,
        });
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [map, enabled, touchMoveRef, livePosRef]);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* Center coordinate origin for 60 FPS overlay sprites */}
      <div className="absolute left-1/2 top-1/2 h-0 w-0">
        {/* Subtle digital neon cyan grid/radar aura matching user's screenshot */}
        <div
          ref={radarRingRef}
          className="absolute left-0 top-0 h-56 w-56 rounded-full border border-emerald-400/25"
          style={{
            background:
              'radial-gradient(circle, rgba(6,182,212,0.14) 0%, rgba(6,182,212,0.04) 48%, rgba(6,182,212,0) 72%)',
            boxShadow: 'inset 0 0 28px rgba(6,182,212,0.18)',
          }}
        >
          <div className="absolute inset-8 rounded-full border border-dashed border-emerald-300/30" />
          <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-emerald-400/15" />
          <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-emerald-400/15" />
        </div>

        {/* Trail / drift smoke / plasma jet pool */}
        {Array.from({ length: TRAIL_COUNT }).map((_, i) => (
          <div
            key={`tr-${i}`}
            ref={(el) => {
              trailDomRefs.current[i] = el;
            }}
            className="absolute left-0 top-0 rounded-full opacity-0 blur-[1px]"
          />
        ))}

        {/* Click/Tap Waypoint Beacon */}
        <div
          ref={waypointDomRef}
          className="absolute left-0 top-0 opacity-0 transition-opacity duration-150"
        >
          <div className="h-9 w-9 animate-ping rounded-full border-2 border-emerald-400/70" />
          <div className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-emerald-400 shadow-[0_0_12px_rgba(34,211,238,0.9)]" />
        </div>

        {/* Collectible Golden Energy Stars across real GPS streets */}
        {starsRef.current.map((st, i) => (
          <div
            key={st.id}
            ref={(el) => {
              starDomRefs.current[i] = el;
            }}
            className="absolute left-0 top-0 opacity-0"
          >
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full border-2 shadow-lg ${
                st.isSky
                  ? 'border-emerald-200 bg-emerald-500/85 shadow-[0_0_16px_rgba(34,211,238,0.75)]'
                  : 'border-amber-200 bg-amber-500/90 shadow-[0_0_16px_rgba(245,158,11,0.8)]'
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5 fill-slate-950">
                <path d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14 2 9.27l7.1-1.01L12 2z" />
              </svg>
            </div>
            <div className="mt-0.5 text-center text-[9px] font-bold text-slate-900 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
              +{st.pts}
            </div>
          </div>
        ))}

        {/* Player floating badge */}
        <div
          ref={burstDomRef}
          className="absolute left-0 top-0 whitespace-nowrap rounded-lg bg-amber-400 px-2 py-0.5 text-xs font-extrabold text-slate-950 opacity-0 shadow-lg"
        >
          +20 pkt
        </div>

        {/* Overhead GTA 1 Player Sprite */}
        <div ref={playerWrapRef} className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2">
          <div
            ref={playerInnerRef}
            className="relative flex items-center justify-center will-change-transform"
          >
            {travelMode === 'drive' ? (
              /* Top-down Red & Cyan Sports Car (echoing user's demo video drifting car) */
              <svg viewBox="0 0 64 96" className="h-16 w-11 drop-shadow-[0_8px_12px_rgba(0,0,0,0.8)]">
                {/* Headlight beams */}
                <polygon points="10,12 2,0 26,0 22,12" fill="rgba(254,240,138,0.45)" />
                <polygon points="42,12 38,0 62,0 54,12" fill="rgba(254,240,138,0.45)" />
                {/* Tires */}
                <rect x="4" y="20" width="6" height="16" rx="2" fill="#0f172a" />
                <rect x="54" y="20" width="6" height="16" rx="2" fill="#0f172a" />
                <rect x="4" y="62" width="6" height="18" rx="2" fill="#0f172a" />
                <rect x="54" y="62" width="6" height="18" rx="2" fill="#0f172a" />
                {/* Chassis */}
                <rect x="9" y="12" width="46" height="74" rx="14" fill="#e11d48" stroke="#fda4af" strokeWidth="1.5" />
                {/* Racing stripe */}
                <rect x="29" y="12" width="6" height="74" fill="#f8fafc" opacity="0.85" />
                {/* Windshield & roof */}
                <path d="M14 34 Q32 24 50 34 L48 64 Q32 70 16 64 Z" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
                <rect x="17" y="42" width="30" height="16" rx="5" fill="#be123c" />
                {/* Spoiler */}
                <rect x="12" y="80" width="40" height="5" rx="2" fill="#0f172a" />
                {/* Taillights */}
                <rect x="13" y="84" width="11" height="3" rx="1" fill="#fb7185" />
                <rect x="40" y="84" width="11" height="3" rx="1" fill="#fb7185" />
              </svg>
            ) : travelMode === 'fly' ? (
              /* Top-down Cyber Jet / Hover Wing */
              <svg viewBox="0 0 84 84" className="h-20 w-20 drop-shadow-[0_18px_14px_rgba(0,0,0,0.65)]">
                {/* Thruster flame */}
                <polygon points="34,64 42,84 50,64" fill="#22d3ee" opacity="0.9" />
                <polygon points="38,64 42,76 46,64" fill="#e0f2fe" />
                {/* Swept wings */}
                <polygon points="42,10 6,56 26,56 42,40 58,56 78,56" fill="#0284c7" stroke="#67e8f9" strokeWidth="2" />
                {/* Tail fins */}
                <polygon points="32,54 22,68 38,64" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
                <polygon points="52,54 62,68 46,64" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
                {/* Fuselage */}
                <path d="M42 4 L50 28 L50 62 L42 66 L34 62 L34 28 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
                {/* Cockpit */}
                <ellipse cx="42" cy="27" rx="4.5" ry="9" fill="#06b6d4" stroke="#083344" strokeWidth="1.2" />
              </svg>
            ) : (
              /* Top-down GTA 1 Avatar (Chód / Bieg) */
              <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_6px_8px_rgba(0,0,0,0.85)]">
                {/* Halo ring */}
                <circle
                  cx="32"
                  cy="32"
                  r="24"
                  fill="none"
                  stroke={travelMode === 'run' ? '#fbbf24' : '#22d3ee'}
                  strokeWidth="2.5"
                  opacity="0.85"
                />
                {/* Forward direction chevron */}
                <polygon
                  points="32,2 25,11 39,11"
                  fill={travelMode === 'run' ? '#fbbf24' : '#22d3ee'}
                />
                {/* Backpack */}
                <rect x="22" y="34" width="20" height="12" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
                {/* Shoulders / jacket */}
                <ellipse cx="32" cy="31" rx="14" ry="8" fill={travelMode === 'run' ? '#f59e0b' : '#06b6d4'} stroke="#0f172a" strokeWidth="2" />
                {/* Arms */}
                <circle cx="17" cy="26" r="4.5" fill="#fde68a" stroke="#0f172a" strokeWidth="1.5" />
                <circle cx="47" cy="34" r="4.5" fill="#fde68a" stroke="#0f172a" strokeWidth="1.5" />
                {/* Head */}
                <circle cx="32" cy="28" r="8" fill="#fde68a" stroke="#0f172a" strokeWidth="2" />
                {/* Hair */}
                <path d="M24.5 29 A8 8 0 0 1 39.5 29 Q32 23 24.5 29 Z" fill="#1e293b" />
              </svg>
            )}
          </div>

          {/* Crisp floating tag */}
          <div className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-emerald-400/60 bg-white/95 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-emerald-800 shadow-lg">
            {travelMode === 'fly'
              ? 'LOT · JET'
              : travelMode === 'drive'
                ? 'AUTO · TURBO'
                : travelMode === 'run'
                  ? 'BIEG'
                  : 'AWATAR LIVE'}
          </div>
        </div>
      </div>
    </div>
  );
};

/** Embedded real 360° Google Street View Panorama */
const StreetViewStage: React.FC<{
  position: { lat: number; lng: number };
  onFallbackSatellite: () => void;
}> = ({ position, onFallbackSatellite }) => {
  const streetViewLib = useMapsLibrary('streetView');
  const panoContainerRef = useRef<HTMLDivElement | null>(null);
  const panoRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const el = panoContainerRef.current;
    if (!streetViewLib || !el) return;

    setUnavailable(false);
    const service = new streetViewLib.StreetViewService();
    let cancelled = false;

    service
      .getPanorama({
        location: { lat: position.lat, lng: position.lng },
        radius: 450,
        source: streetViewLib.StreetViewSource.OUTDOOR,
      })
      .then((res) => {
        if (cancelled) return;
        const panoPos = res.data.location?.latLng;
        if (!panoPos) {
          setUnavailable(true);
          return;
        }
        if (!panoRef.current) {
          panoRef.current = new streetViewLib.StreetViewPanorama(el, {
            position: panoPos,
            pov: { heading: 25, pitch: 4 },
            zoom: 1,
            addressControl: true,
            linksControl: true,
            panControl: true,
            enableCloseButton: false,
          });
        } else {
          panoRef.current.setPosition(panoPos);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setUnavailable(true);
      });

    return () => {
      cancelled = true;
    };
  }, [streetViewLib, position.lat, position.lng]);

  useEffect(() => {
    return () => {
      panoRef.current = null;
    };
  }, []);

  return (
    <div className="relative h-full w-full bg-white/95">
      <div ref={panoContainerRef} className="h-full w-full" />
      {unavailable && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/95 p-6 text-center">
          <div className="max-w-sm space-y-3 rounded-2xl border border-emerald-100 bg-white/95 p-5 shadow-2xl">
            <Eye className="mx-auto h-7 w-7 text-amber-400" />
            <p className="text-sm font-semibold text-slate-900">
              Brak widoku Street View w tym dokładnym punkcie
            </p>
            <p className="text-xs text-slate-600">
              Przejedź na pobliską ulicę w trybie GTA 1 albo przełącz się na Google 3D Live.
            </p>
            <button
              type="button"
              onClick={onFallbackSatellite}
              className="h-9 rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Wróć do mapy GTA 1
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/** Photorealistic Google 3D Tiles explorer with optional auto-orbit flyover */
const Live3DView: React.FC<{
  target: { lat: number; lng: number; seq: number };
  orbiting: boolean;
}> = ({ target, orbiting }) => {
  useMapsLibrary('maps3d');
  const [heading, setHeading] = useState(18);
  const [tilt, setTilt] = useState(66);
  const [range, setRange] = useState(820);

  useEffect(() => {
    if (!orbiting) return;
    const id = window.setInterval(() => {
      setHeading((h) => (h + 0.8) % 360);
    }, 60);
    return () => window.clearInterval(id);
  }, [orbiting]);

  return (
    <div className="relative h-full w-full bg-white/95">
      <Map3D
        key={`${target.seq}`}
        internalUsageAttributionIds={ATTRIBUTION_IDS}
        mode="SATELLITE"
        center={{ lat: target.lat, lng: target.lng, altitude: 60 }}
        range={range}
        heading={heading}
        tilt={tilt}
        roll={0}
        onCameraChanged={(ev) => {
          if (orbiting) return;
          if (typeof ev.detail.heading === 'number') setHeading(ev.detail.heading);
          if (typeof ev.detail.tilt === 'number') setTilt(ev.detail.tilt);
          if (typeof ev.detail.range === 'number') setRange(ev.detail.range);
        }}
        style={{ width: '100%', height: '100%' }}
      />
      <div className="pointer-events-none absolute bottom-20 left-1/2 z-10 -translate-x-1/2 rounded-xl border border-emerald-100 bg-white/95 px-3 py-1.5 text-[11px] text-slate-700 shadow-lg">
        Przeciągaj, obracaj dwoma palcami i zbliżaj dowolne miejsce na Ziemi w 3D
      </div>
    </div>
  );
};

export const LiveWorldMap: React.FC<LiveWorldMapProps> = ({
  selectedCityId,
  travelMode,
  engineStyle = 'standard',
  touchMoveRef,
  externalTarget,
  onEnterGigCity,
  onExplorePlace,
  onCollectCoin,
  onMovingChange,
  onEngineModeChange,
}) => {
  const activePreset = ENGINE_PRESETS[engineStyle];
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const initialHub = useMemo(
    () => GIG_HUBS.find((h) => h.cityId === selectedCityId) ?? GIG_HUBS[0],
    [selectedCityId],
  );
  const webgl2Ok = useMemo(() => hasHardwareWebGL2(), []);

  const [engine, setEngine] = useState<EngineMode>('satellite');
  const [gtaMode, setGtaMode] = useState(true);
  const [tiltDeg, setTiltDeg] = useState<0 | 45>(0);
  const [mapTypeId, setMapTypeId] = useState<'hybrid' | 'roadmap'>('hybrid');
  const [orbiting, setOrbiting] = useState(false);

  const [target, setTarget] = useState(() =>
    externalTarget
      ? {
          lat: externalTarget.lat,
          lng: externalTarget.lng,
          zoom: 17,
          name: externalTarget.name,
          address: externalTarget.subtitle,
          seq: externalTarget.seq + 100,
        }
      : {
          lat: initialHub.lat,
          lng: initialHub.lng,
          zoom: 18,
          name: initialHub.label,
          address: initialHub.subtitle,
          seq: 1,
        },
  );
  const [openHubId, setOpenHubId] = useState<CityId | null>(null);
  const [telemetry, setTelemetry] = useState<HudTelemetry>({
    lat: target.lat,
    lng: target.lng,
    speedKmh: 0,
    zoom: target.zoom,
    headingDeg: 0,
  });

  // Always holds the player's live world GPS spot so Street View / 3D open right where you drove!
  const livePosRef = useRef({ lat: target.lat, lng: target.lng, zoom: target.zoom });
  const zoomControlRef = useRef<((delta: number) => void) | null>(null);

  useEffect(() => {
    onEngineModeChange?.(engine === 'satellite' && gtaMode);
  }, [engine, gtaMode, onEngineModeChange]);

  useEffect(() => {
    if (!externalTarget) return;
    setTarget({
      lat: externalTarget.lat,
      lng: externalTarget.lng,
      zoom: 17,
      name: externalTarget.name,
      address: externalTarget.subtitle,
      seq: externalTarget.seq + 100,
    });
    livePosRef.current = { lat: externalTarget.lat, lng: externalTarget.lng, zoom: 17 };
    setOpenHubId(null);
  }, [externalTarget?.seq]);

  const handleChoosePlace = useCallback(
    (pos: { lat: number; lng: number; name: string; address: string }) => {
      setTarget((prev) => ({
        lat: pos.lat,
        lng: pos.lng,
        zoom: 18,
        name: pos.name,
        address: pos.address,
        seq: prev.seq + 1,
      }));
      livePosRef.current = { lat: pos.lat, lng: pos.lng, zoom: 18 };
      setOpenHubId(null);
      onExplorePlace(pos.name);
    },
    [onExplorePlace],
  );

  const handleSelectHub = (hub: HubLocation) => {
    setTarget((prev) => ({
      lat: hub.lat,
      lng: hub.lng,
      zoom: 18,
      name: hub.label,
      address: hub.subtitle,
      seq: prev.seq + 1,
    }));
    livePosRef.current = { lat: hub.lat, lng: hub.lng, zoom: 18 };
    setOpenHubId(null);
    onExplorePlace(hub.label);
  };

  const openEngineAtCurrentSpot = (nextEngine: EngineMode) => {
    const p = livePosRef.current;
    setOrbiting(false);
    setTarget((prev) => ({
      ...prev,
      lat: p.lat,
      lng: p.lng,
      zoom: p.zoom,
      seq: prev.seq + 1,
    }));
    setEngine(nextEngine);
  };

  if (!apiKey) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-white/95 p-6 text-center">
        <div className="max-w-md space-y-3 rounded-2xl border border-emerald-100 bg-white/95 p-6 shadow-2xl">
          <MapPin className="mx-auto h-8 w-8 text-emerald-700" />
          <h2 className="text-base font-bold text-slate-900">Brak klucza Google Maps</h2>
          <p className="text-xs text-slate-600">
            Skonfiguruj Google Maps Platform w panelu ustawień, aby włączyć mapy satelitarne, tryb GTA 1, Google 3D Live i Street View 360°.
          </p>
        </div>
      </div>
    );
  }

  const gtaActive = engine === 'satellite' && gtaMode;

  return (
    <APIProvider
      apiKey={apiKey}
      version="alpha"
      language="pl"
      region="PL"
      libraries={['places', 'marker', 'maps3d', 'streetView']}
    >
      <div className="relative h-full w-full overflow-hidden bg-white/95">
        {/* Full-viewport Google Maps Engine */}
        {engine === 'streetview' ? (
          <StreetViewStage
            position={{ lat: livePosRef.current.lat, lng: livePosRef.current.lng }}
            onFallbackSatellite={() => setEngine('satellite')}
          />
        ) : engine === '3d' && webgl2Ok ? (
          <Live3DView
            target={{ lat: livePosRef.current.lat, lng: livePosRef.current.lng, seq: target.seq }}
            orbiting={orbiting}
          />
        ) : (
          <div className="relative h-full w-full" style={{ filter: activePreset.mapFilter !== 'none' ? activePreset.mapFilter : undefined }}>
          <GoogleMap
            internalUsageAttributionIds={ATTRIBUTION_IDS}
            mapId="DEMO_MAP_ID"
            defaultCenter={{ lat: target.lat, lng: target.lng }}
            defaultZoom={target.zoom}
            tilt={tiltDeg}
            mapTypeId={mapTypeId}
            gestureHandling="greedy"
            disableDefaultUI={true}
            streetViewControl={false}
            mapTypeControl={false}
            fullscreenControl={false}
            zoomControl={false}
            style={{ width: '100%', height: '100%' }}
          >
            <SatelliteCameraSync
              target={target}
              tiltDeg={tiltDeg}
              zoomControlRef={zoomControlRef}
            />

            <GtaWorldController
              enabled={gtaActive}
              travelMode={travelMode}
              target={target}
              touchMoveRef={touchMoveRef}
              livePosRef={livePosRef}
              onCollectCoin={onCollectCoin}
              onMovingChange={onMovingChange}
              onTelemetry={setTelemetry}
            />

            {GIG_HUBS.map((hub) => (
              <AdvancedMarker
                key={hub.cityId}
                position={{ lat: hub.lat, lng: hub.lng }}
                title={hub.label}
                onClick={() => {
                  if (gtaActive) {
                    setOpenHubId(hub.cityId);
                  } else {
                    handleSelectHub(hub);
                  }
                }}
              >
                <Pin
                  background={hub.cityId === selectedCityId ? '#06b6d4' : '#f59e0b'}
                  borderColor="#0f172a"
                  glyphColor="#0f172a"
                />
              </AdvancedMarker>
            ))}

            {openHubId && (
              <InfoWindow
                position={{
                  lat: (GIG_HUBS.find((h) => h.cityId === openHubId) ?? initialHub).lat,
                  lng: (GIG_HUBS.find((h) => h.cityId === openHubId) ?? initialHub).lng,
                }}
                onCloseClick={() => setOpenHubId(null)}
              >
                <div className="min-w-[170px] space-y-1.5 p-1 text-slate-900">
                  <div className="text-xs font-bold">
                    {(GIG_HUBS.find((h) => h.cityId === openHubId) ?? initialHub).label}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {(GIG_HUBS.find((h) => h.cityId === openHubId) ?? initialHub).subtitle}
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onEnterGigCity(openHubId)}
                      className="rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-700"
                    >
                      Wejdź do GigMiasto 3D
                    </button>
                    <button
                      type="button"
                      onClick={() => openEngineAtCurrentSpot('streetview')}
                      className="rounded-md bg-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-900 hover:bg-slate-300"
                    >
                      Street View
                    </button>
                  </div>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
          {activePreset.mapTintOverlay !== 'none' && (
            <div
              className="pointer-events-none absolute inset-0 z-[5]"
              style={{ background: activePreset.mapTintOverlay }}
            />
          )}
          </div>
        )}

        {/* Top floating search + engine controls */}
        <div className="pointer-events-none fixed inset-x-3 top-[208px] z-20 mx-auto flex max-w-2xl flex-col gap-1.5 md:top-[166px]">
          <div className="pointer-events-auto">
            <WorldPlaceSearch onPlaceChosen={handleChoosePlace} />
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setEngine('satellite');
                setGtaMode(true);
              }}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold shadow-lg transition-colors ${
                gtaActive
                  ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                  : 'border-emerald-100 bg-white/95 text-slate-800 hover:border-emerald-400'
              }`}
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>GTA 1 Live</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEngine('satellite');
                setGtaMode(false);
              }}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold shadow-lg transition-colors ${
                engine === 'satellite' && !gtaMode
                  ? 'border-sky-300 bg-sky-500 text-slate-950'
                  : 'border-emerald-100 bg-white/95 text-slate-800 hover:border-sky-400'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Mapa</span>
            </button>

            <button
              type="button"
              onClick={() => openEngineAtCurrentSpot('3d')}
              disabled={!webgl2Ok}
              title={webgl2Ok ? 'Fotorealistyczne 3D Google' : 'Wymaga WebGL2'}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold shadow-lg transition-colors disabled:opacity-50 ${
                engine === '3d'
                  ? 'border-amber-300 bg-amber-500 text-slate-950'
                  : 'border-emerald-100 bg-white/95 text-slate-800 hover:border-amber-400'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              <span>Google 3D</span>
            </button>

            <button
              type="button"
              onClick={() => openEngineAtCurrentSpot('streetview')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold shadow-lg transition-colors ${
                engine === 'streetview'
                  ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                  : 'border-emerald-100 bg-white/95 text-slate-800 hover:border-emerald-400'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Street View 360°</span>
            </button>

            {engine === 'satellite' && (
              <>
                <button
                  type="button"
                  onClick={() => setMapTypeId((t) => (t === 'hybrid' ? 'roadmap' : 'hybrid'))}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-100 bg-white/95 px-2.5 text-xs font-medium text-slate-800 shadow-lg hover:border-slate-500"
                >
                  <Compass className="h-3.5 w-3.5 text-emerald-700" />
                  <span>{mapTypeId === 'hybrid' ? 'Ulice' : 'Satelita'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTiltDeg((t) => (t === 0 ? 45 : 0))}
                  title="Przełącz widok z góry (0°) i izometryczny (45°)"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-100 bg-white/95 px-2 text-xs font-medium text-slate-800 shadow-lg hover:border-slate-500"
                >
                  <span>{tiltDeg === 0 ? 'Z góry' : '45°'}</span>
                </button>
              </>
            )}

            {engine === '3d' && webgl2Ok && (
              <button
                type="button"
                onClick={() => setOrbiting((o) => !o)}
                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold shadow-lg ${
                  orbiting
                    ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                    : 'border-emerald-100 bg-white/95 text-emerald-800 hover:border-emerald-400'
                }`}
              >
                <Orbit className="h-3.5 w-3.5" />
                <span>{orbiting ? 'Stop lotu' : 'Orbituj 3D'}</span>
              </button>
            )}
          </div>

          {/* Compact live telemetry pill when roaming the planet in GTA 1 mode */}
          {gtaActive && (
            <div className="pointer-events-none mx-auto flex items-center gap-2.5 rounded-full border border-emerald-500/35 bg-white/95 px-3 py-1 text-[10px] font-medium text-slate-800 shadow-lg sm:text-[11px]">
              <span className="inline-flex items-center gap-1 font-mono text-emerald-700 tabular-nums">
                <Crosshair className="h-3 w-3" />
                {telemetry.lat.toFixed(4)}, {telemetry.lng.toFixed(4)}
              </span>
              <span className="h-3 w-px bg-emerald-50" />
              <span className="font-mono font-bold text-amber-700 tabular-nums">
                {telemetry.speedKmh} km/h
              </span>
              <span className="hidden h-3 w-px bg-emerald-50 sm:block" />
              <span className="hidden text-slate-700 sm:inline">
                WASD / joystick lub kliknij na mapie
              </span>
            </div>
          )}
        </div>

        {/* Bottom quick-jump & live GPS controls bar */}
        <div className="pointer-events-auto fixed bottom-3 left-1/2 z-20 flex max-w-[96vw] -translate-x-1/2 items-center gap-1.5 overflow-x-auto rounded-2xl border border-emerald-100 bg-white/95 p-1.5 shadow-2xl">
          {engine === 'satellite' && (
            <div className="flex shrink-0 items-center gap-1 border-r border-emerald-100 pr-1.5">
              <button
                type="button"
                aria-label="Oddal mapę"
                onClick={() => zoomControlRef.current?.(-1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-100 bg-white/95 text-slate-800 hover:border-emerald-400 hover:text-emerald-700"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Przybliż mapę"
                onClick={() => zoomControlRef.current?.(1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-100 bg-white/95 text-slate-800 hover:border-emerald-400 hover:text-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="hidden items-center gap-1.5 border-r border-emerald-100 pr-2 text-xs text-slate-700 md:flex">
            <Navigation className="h-3.5 w-3.5 text-emerald-700" />
            <span className="max-w-[120px] truncate font-semibold text-slate-900">{target.name}</span>
          </div>

          {GIG_HUBS.map((hub) => (
            <button
              key={hub.cityId}
              type="button"
              onClick={() => handleSelectHub(hub)}
              className="h-8 shrink-0 rounded-lg border border-emerald-100 bg-white/95 px-2.5 text-xs font-medium text-slate-800 hover:border-emerald-400 hover:text-emerald-700 whitespace-nowrap"
            >
              {hub.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => openEngineAtCurrentSpot('streetview')}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 px-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-500/30 whitespace-nowrap"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Street View tutaj</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const p = livePosRef.current;
              const matching = GIG_HUBS.find(
                (h) => Math.hypot(h.lat - p.lat, h.lng - p.lng) < 0.08,
              );
              onEnterGigCity(matching?.cityId ?? selectedCityId);
            }}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-3 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Rynek 3D</span>
          </button>
        </div>
      </div>
    </APIProvider>
  );
};
