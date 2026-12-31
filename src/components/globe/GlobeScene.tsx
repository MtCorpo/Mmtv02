import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  ArrowRight,
  Bus,
  CheckCircle2,
  Map as MapIcon,
  MapPin,
  Plane,
  Search,
  Sparkles,
  Star,
  Ticket,
  TrainFront,
  X,
} from 'lucide-react';
import type { CityId, DigitalTicket, TransitTicketType } from '../../types';
import {
  computeTripQuotes,
  REGIONS,
  WORLD_CAPITALS,
  type WorldCapital,
  type WorldRegion,
} from '../../data/worldCapitals';

interface GlobeSceneProps {
  points: number;
  currentCapitalCode: string;
  visitedCapitals: string[];
  tickets: DigitalTicket[];
  onPurchaseTicket: (
    from: WorldCapital,
    to: WorldCapital,
    type: TransitTicketType,
    costPts: number,
    cashbackPts: number,
    distanceKm: number,
    durationLabel: string,
  ) => void;
  onEnterCity: (cityId: CityId) => void;
  onOpenGoogleLive: (capital: WorldCapital) => void;
}

const GLOBE_RADIUS = 3.2;

function latLngToVec3(lat: number, lng: number, radius = GLOBE_RADIUS): THREE.Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

function buildArcPoints(from: WorldCapital, to: WorldCapital, segments = 40): THREE.Vector3[] {
  const a = latLngToVec3(from.lat, from.lng, GLOBE_RADIUS + 0.05);
  const b = latLngToVec3(to.lat, to.lng, GLOBE_RADIUS + 0.05);
  const dist = a.distanceTo(b);
  const lift = Math.min(2.2, 0.35 + dist * 0.28);
  const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_RADIUS + lift);
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  return curve.getPoints(segments);
}

const TICKET_ICON = {
  transit: Bus,
  rail: TrainFront,
  flight: Plane,
  portal: Sparkles,
} as const;

export const GlobeScene: React.FC<GlobeSceneProps> = ({
  points,
  currentCapitalCode,
  visitedCapitals,
  tickets,
  onPurchaseTicket,
  onEnterCity,
  onOpenGoogleLive,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState<'Wszystkie' | WorldRegion>('Wszystkie');
  const [selectedCode, setSelectedCode] = useState<string>(() =>
    currentCapitalCode === 'PL' ? 'JP' : 'PL',
  );
  const [showList, setShowList] = useState(false);
  const [showTickets, setShowTickets] = useState(false);

  const selectedCap = useMemo(
    () => WORLD_CAPITALS.find((c) => c.code === selectedCode) ?? WORLD_CAPITALS[0],
    [selectedCode],
  );
  const currentCap = useMemo(
    () => WORLD_CAPITALS.find((c) => c.code === currentCapitalCode) ?? WORLD_CAPITALS[0],
    [currentCapitalCode],
  );

  const isVisited = visitedCapitals.includes(selectedCap.code);
  const isSameAsCurrent = selectedCap.code === currentCap.code;

  const quotes = useMemo(
    () => computeTripQuotes(currentCap, selectedCap, !isVisited),
    [currentCap, selectedCap, isVisited],
  );

  const filteredCapitals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return WORLD_CAPITALS.filter((c) => {
      if (regionFilter !== 'Wszystkie' && c.region !== regionFilter) return false;
      if (!q) return true;
      return (
        c.country.toLowerCase().includes(q) ||
        c.capital.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
      );
    });
  }, [search, regionFilter]);

  // Keep refs updated so Three.js scene never tears down on selection/state change
  const selectedCodeRef = useRef(selectedCode);
  const currentCodeRef = useRef(currentCapitalCode);
  const visitedRef = useRef(visitedCapitals);
  const ticketsRef = useRef(tickets);

  useEffect(() => { selectedCodeRef.current = selectedCode; }, [selectedCode]);
  useEffect(() => { currentCodeRef.current = currentCapitalCode; }, [currentCapitalCode]);
  useEffect(() => { visitedRef.current = visitedCapitals; }, [visitedCapitals]);
  useEffect(() => { ticketsRef.current = tickets; }, [tickets]);

  // Camera target trigger when selecting a capital from list/search
  const focusTriggerRef = useRef<{ lat: number; lng: number; seq: number }>({
    lat: selectedCap.lat,
    lng: selectedCap.lng,
    seq: 0,
  });

  const focusCapital = (cap: WorldCapital) => {
    setSelectedCode(cap.code);
    focusTriggerRef.current = {
      lat: cap.lat,
      lng: cap.lng,
      seq: focusTriggerRef.current.seq + 1,
    };
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040914');

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    const initialDir = latLngToVec3(50, 18, 9.6);
    camera.position.copy(initialDir);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.6;
    controls.maxDistance = 14.5;
    controls.rotateSpeed = 0.65;
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };

    // Lights
    scene.add(new THREE.HemisphereLight(0xbae6fd, 0x0f172a, 0.95));
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.85);
    sun.position.set(10, 8, 12);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0x06b6d4, 0.85);
    rim.position.set(-12, -4, -10);
    scene.add(rim);

    // Subtle deep-space starfield
    const starCount = 480;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 24 + Math.random() * 24;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = r * Math.cos(ph);
      starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.09, transparent: true, opacity: 0.72 });
    scene.add(new THREE.Points(starGeo, starMat));

    // Earth Globe with realistic generated texture
    const texLoader = new THREE.TextureLoader();
    const earthTex = texLoader.load(`${import.meta.env.BASE_URL}../src/assets/images/earth_globe_digital_1798724685943.jpg`, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    });
    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48);
    const earthMat = new THREE.MeshStandardMaterial({
      map: earthTex,
      roughness: 0.68,
      metalness: 0.14,
      emissive: new THREE.Color(0x0a1c36),
      emissiveIntensity: 0.32,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earthMesh);

    // Atmosphere Fresnel halo shell
    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.035, 48, 32);
    const atmoMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      side: THREE.BackSide,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(atmoGeo, atmoMat));

    // =====================================================
    // 192 WORLD CAPITAL MARKERS (InstancedMesh — 2 draw calls!)
    // =====================================================
    const count = WORLD_CAPITALS.length;
    const pinHeadGeo = new THREE.SphereGeometry(0.055, 10, 8);
    const pinHeadMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pinHeads = new THREE.InstancedMesh(pinHeadGeo, pinHeadMat, count);

    const pinStalkGeo = new THREE.CylinderGeometry(0.008, 0.012, 0.18, 6);
    const pinStalkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 });
    const pinStalks = new THREE.InstancedMesh(pinStalkGeo, pinStalkMat, count);

    const dummy = new THREE.Object3D();
    const upAxis = new THREE.Vector3(0, 1, 0);
    const tmpColor = new THREE.Color();

    function updateCapitalInstances() {
      const sel = selectedCodeRef.current;
      const cur = currentCodeRef.current;
      const vis = new Set(visitedRef.current);

      WORLD_CAPITALS.forEach((cap, idx) => {
        const isSel = cap.code === sel;
        const isCur = cap.code === cur;
        const isHub = Boolean(cap.linkedCityId);
        const visited = vis.has(cap.code);

        const stalkLen = isSel ? 2.1 : isCur ? 1.8 : isHub ? 1.45 : 1.0;
        const normal = latLngToVec3(cap.lat, cap.lng, 1).normalize();

        // Stalk
        const stalkCenter = normal.clone().multiplyScalar(GLOBE_RADIUS + 0.08 * stalkLen);
        dummy.position.copy(stalkCenter);
        dummy.quaternion.setFromUnitVectors(upAxis, normal);
        dummy.scale.set(1, stalkLen, 1);
        dummy.updateMatrix();
        pinStalks.setMatrixAt(idx, dummy.matrix);

        // Pin Head
        const headPos = normal.clone().multiplyScalar(GLOBE_RADIUS + 0.16 * stalkLen);
        dummy.position.copy(headPos);
        dummy.scale.setScalar(isSel ? 1.75 : isCur ? 1.5 : isHub ? 1.25 : 0.92);
        dummy.updateMatrix();
        pinHeads.setMatrixAt(idx, dummy.matrix);

        if (isSel) tmpColor.set('#fbbf24');
        else if (isCur) tmpColor.set('#22d3ee');
        else if (visited) tmpColor.set('#34d399');
        else if (isHub) tmpColor.set('#38bdf8');
        else tmpColor.set('#e2e8f0');
        pinHeads.setColorAt(idx, tmpColor);
      });

      pinStalks.instanceMatrix.needsUpdate = true;
      pinHeads.instanceMatrix.needsUpdate = true;
      if (pinHeads.instanceColor) pinHeads.instanceColor.needsUpdate = true;
    }

    updateCapitalInstances();
    scene.add(pinStalks);
    scene.add(pinHeads);

    // Dynamic arc group: active planned route + purchased ticket arcs
    const arcGroup = new THREE.Group();
    scene.add(arcGroup);
    let lastArcKey = '';

    function rebuildArcs() {
      const sel = selectedCodeRef.current;
      const cur = currentCodeRef.current;
      const tCount = ticketsRef.current.length;
      const key = `${cur}->${sel}:${tCount}:${visitedRef.current.length}`;
      if (key === lastArcKey) return;
      lastArcKey = key;

      updateCapitalInstances();

      while (arcGroup.children.length > 0) {
        const child = arcGroup.children.pop() as THREE.Line;
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }

      const capByCode = new Map(WORLD_CAPITALS.map((c) => [c.code, c]));

      // Past ticket arcs (subtle emerald)
      for (const tk of ticketsRef.current.slice(0, 14)) {
        const a = capByCode.get(tk.fromCode);
        const b = capByCode.get(tk.toCode);
        if (!a || !b || a.code === b.code) continue;
        const pts = buildArcPoints(a, b, 28);
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const mat = new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.45 });
        arcGroup.add(new THREE.Line(geo, mat));
      }

      // Active planned trip arc (bright amber/cyan)
      const fromCap = capByCode.get(cur);
      const toCap = capByCode.get(sel);
      if (fromCap && toCap && fromCap.code !== toCap.code) {
        const pts = buildArcPoints(fromCap, toCap, 48);
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const mat = new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.95 });
        arcGroup.add(new THREE.Line(geo, mat));
      }
    }

    // Raycast tap/click on any of the 192 capital pins
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let downPt = { x: 0, y: 0, t: 0 };

    const onDown = (e: PointerEvent) => {
      downPt = { x: e.clientX, y: e.clientY, t: performance.now() };
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y) > 10) return;
      if (performance.now() - downPt.t > 450) return;

      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);

      const hits = raycaster.intersectObject(pinHeads, false);
      if (hits.length > 0 && typeof hits[0].instanceId === 'number') {
        const chosen = WORLD_CAPITALS[hits[0].instanceId];
        if (chosen) {
          focusCapital(chosen);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let lastFocusSeq = 0;
    let isUserDragging = false;
    const goalDir = new THREE.Vector3();

    const onCtrlStart = () => {
      isUserDragging = true;
      lastFocusSeq = focusTriggerRef.current.seq;
      goalDir.copy(camera.position);
    };
    const onCtrlEnd = () => {
      isUserDragging = false;
    };
    controls.addEventListener('start', onCtrlStart);
    controls.addEventListener('end', onCtrlEnd);

    function tick() {
      if (disposed) return;
      rebuildArcs();

      if (focusTriggerRef.current.seq > lastFocusSeq) {
        lastFocusSeq = focusTriggerRef.current.seq;
        const dist = camera.position.length();
        goalDir.copy(latLngToVec3(focusTriggerRef.current.lat, focusTriggerRef.current.lng, dist));
      }

      if (lastFocusSeq > 0 && camera.position.distanceTo(goalDir) > 0.15 && !isUserDragging) {
        camera.position.lerp(goalDir, 0.08);
      }

      controls.update();
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      earthTex.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      pinHeadGeo.dispose();
      pinHeadMat.dispose();
      pinStalkGeo.dispose();
      pinStalkMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-white/95 touch-none">
      {/* WebGL 3D Globe Mount */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Top-left compact stats & 192 capitals search toggle */}
      <div className="pointer-events-auto fixed left-3 top-[170px] z-20 flex flex-col gap-2 sm:left-4 md:top-[128px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setShowTickets(false);
              setShowList((v) => !v);
            }}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold shadow-xl transition-colors ${
              showList
                ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                : 'border-emerald-100 bg-white/95 text-white hover:border-emerald-400'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            <span>192 stolice</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowList(false);
              setShowTickets((v) => !v);
            }}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold shadow-xl transition-colors ${
              showTickets
                ? 'border-amber-300 bg-amber-500 text-slate-950'
                : 'border-emerald-100 bg-white/95 text-amber-700 hover:border-amber-400'
            }`}
          >
            <Ticket className="h-3.5 w-3.5" />
            <span>Bilety ({tickets.length})</span>
          </button>
        </div>

        {/* Searchable 192-capital directory */}
        {showList && (
          <div className="flex max-h-[52vh] w-[min(320px,88vw)] flex-col overflow-hidden rounded-2xl border border-emerald-100 bg-white/95 shadow-2xl">
            <div className="flex items-center gap-2 border-b border-emerald-100 p-2.5">
              <Search className="h-4 w-4 shrink-0 text-emerald-700" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Szukaj kraju lub stolicy..."
                className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowList(false)}
                aria-label="Zamknij listę"
                className="text-slate-600 hover:text-emerald-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex gap-1 overflow-x-auto border-b border-emerald-100 px-2 py-1.5">
              {REGIONS.map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-semibold ${
                    regionFilter === reg
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-700 hover:bg-white/95'
                  }`}
                >
                  {reg}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto p-1.5">
              {filteredCapitals.map((cap) => {
                const vis = visitedCapitals.includes(cap.code);
                const sel = cap.code === selectedCode;
                return (
                  <button
                    key={cap.code}
                    type="button"
                    onClick={() => {
                      focusCapital(cap);
                      setShowList(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      sel ? 'bg-amber-500/20 text-amber-700' : 'text-slate-800 hover:bg-white/95'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{cap.country}</div>
                      <div className="truncate text-[10px] text-slate-600">
                        {cap.capital} · {cap.region}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {cap.linkedCityId && (
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700">
                          3D
                        </span>
                      )}
                      {vis && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Purchased Digital Tickets Wallet */}
        {showTickets && (
          <div className="flex max-h-[48vh] w-[min(320px,88vw)] flex-col overflow-hidden rounded-2xl border border-emerald-100 bg-white/95 shadow-2xl">
            <div className="flex items-center justify-between border-b border-emerald-100 px-3 py-2.5">
              <span className="text-xs font-bold text-slate-900">Moje cyfrowe bilety ({tickets.length})</span>
              <button
                type="button"
                onClick={() => setShowTickets(false)}
                className="text-slate-600 hover:text-emerald-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-2.5">
              {tickets.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-600">
                  Wybierz stolicę na globie i kup swój pierwszy bilet za zebrane punkty!
                </p>
              ) : (
                tickets.map((tk) => (
                  <div
                    key={tk.id}
                    className="rounded-xl border border-emerald-500/35 bg-emerald-50 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span>{tk.fromName}</span>
                      <ArrowRight className="h-3 w-3 text-emerald-400" />
                      <span>{tk.toName}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-slate-600">
                      <span>{tk.toCountry} · {tk.distanceKm} km · {tk.durationLabel}</span>
                      <span className="font-mono text-amber-700">-{tk.costPts} pkt</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Digital Trip & Transit Ticket Planner Card */}
      <div className="pointer-events-auto fixed bottom-3 left-1/2 z-20 w-[min(640px,95vw)] -translate-x-1/2 rounded-2xl border border-emerald-100 bg-white/95 p-3.5 shadow-2xl sm:p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="truncate font-medium text-emerald-700">{currentCap.capital}</span>
              <ArrowRight className="h-3 w-3 shrink-0" />
              <span className="truncate font-bold text-slate-900">
                {selectedCap.capital}, {selectedCap.country}
              </span>
              {isVisited && (
                <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Odwiedzone
                </span>
              )}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-600">
              {selectedCap.region} · Paszport: <span className="font-mono text-slate-900">{visitedCapitals.length}/192</span> stolic ·
              Twoje punkty: <span className="inline-flex items-center gap-0.5 font-mono font-semibold text-amber-700"><Star className="h-3 w-3 fill-amber-400" />{points}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenGoogleLive(selectedCap)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 text-[11px] font-semibold text-amber-700 hover:bg-amber-500/25"
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>Google Live</span>
            </button>
            {selectedCap.linkedCityId && (
              <button
                type="button"
                onClick={() => onEnterCity(selectedCap.linkedCityId!)}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-500 px-2.5 text-[11px] font-semibold text-slate-950 hover:bg-emerald-400"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Rynek 3D</span>
              </button>
            )}
          </div>
        </div>

        {/* 4 Transit Ticket Choices */}
        {!isSameAsCurrent ? (
          <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {quotes.map((q) => {
              const Icon = TICKET_ICON[q.type];
              const affordable = points >= q.costPts;
              return (
                <button
                  key={q.type}
                  type="button"
                  onClick={() =>
                    onPurchaseTicket(
                      currentCap,
                      selectedCap,
                      q.type,
                      affordable ? q.costPts : 0,
                      q.cashbackPts,
                      q.distanceKm,
                      q.durationLabel,
                    )
                  }
                  className={`flex flex-col items-start rounded-xl border p-2 text-left transition-colors ${
                    affordable
                      ? 'border-emerald-100 bg-white/95 hover:border-amber-400 hover:bg-white/95'
                      : 'border-emerald-500/35 bg-white/95 hover:border-emerald-400'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <Icon className="h-3.5 w-3.5 text-emerald-700" />
                    <span className="font-mono text-[10px] font-bold text-amber-700">
                      {affordable ? `${q.costPts} pkt` : 'E-bilet'}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-[11px] font-semibold text-slate-900">
                    {q.label}
                  </div>
                  <div className="text-[10px] text-slate-600">
                    {q.distanceKm} km · {q.durationLabel}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-2.5 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            <span>Tutaj aktualnie przebywasz! Obróć glob lub dotknij dowolnej z 192 stolic, aby zaplanować podróż.</span>
          </div>
        )}
      </div>
    </div>
  );
};
