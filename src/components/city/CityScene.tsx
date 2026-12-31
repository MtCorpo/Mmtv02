import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Briefcase,
  Home,
  Bus,
  MessageSquare,
  MapPin,
} from 'lucide-react';
import type {
  AtmosphereMode,
  AtmosphereSnapshot,
  CameraViewMode,
  CityConfig,
  CityZone,
  GameEngineStyle,
  Listing,
  LivePresenceUser,
  PersonProfile,
  TravelMode,
} from '../../types';
import { ENGINE_PRESETS } from './engineProfiles';
import {
  buildAvatarMesh,
  buildBench,
  buildCafeSet,
  buildClockTower,
  buildFountainMesh,
  buildRynekLamp,
  buildStreetLamp,
  buildTrafficLight,
  buildTree,
  buildVehicleMesh,
  createCityTextures,
} from './proceduralAssets';

interface CitySceneProps {
  city: CityConfig;
  listings: Listing[];
  people: PersonProfile[];
  liveUsers: LivePresenceUser[];
  selectedListingId: string | null;
  radiusKm: number;
  mode: 'explore' | 'walk';
  travelMode: TravelMode;
  atmosphereMode: AtmosphereMode;
  engineStyle: GameEngineStyle;
  cameraView: CameraViewMode;
  witcherSense?: boolean;
  walkToZoneTrigger: { zone: CityZone; seq: number } | null;
  onSelectListing: (listing: Listing) => void;
  onSelectPerson: (person: PersonProfile) => void;
  onPlayerMove: (pos: { x: number; z: number; heading: number }) => void;
  onNearbyPersonChange: (person: PersonProfile | null) => void;
  onZoneChange: (zone: CityZone) => void;
  onCollectCoin: (points: number, isSky: boolean) => void;
  onAtmosphereChange: (snapshot: AtmosphereSnapshot) => void;
  onMovingChange?: (isMoving: boolean) => void;
  touchMoveRef: React.MutableRefObject<{ x: number; z: number }>;
  resetCameraTrigger: number;
}

const _projVec = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _camFwd = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _skyDay = new THREE.Color('#4a7eb5');
const _skyDusk = new THREE.Color('#1c2a49');
const _skyNight = new THREE.Color('#070d1c');
const _hemiSkyDay = new THREE.Color('#e0f2fe');
const _hemiSkyDusk = new THREE.Color('#fbbf24');
const _hemiSkyNight = new THREE.Color('#3b82f6');
const _keyDay = new THREE.Color('#fffbeb');
const _keyDusk = new THREE.Color('#fdba74');
const _keyNight = new THREE.Color('#93c5fd');
const _tmpColor = new THREE.Color();
const _tmpSky = new THREE.Color();
const _tmpKey = new THREE.Color();
const _tmpHemi = new THREE.Color();
const _tmpFog = new THREE.Color();
const _tmpRim = new THREE.Color();
const _tmpWater = new THREE.Color();
const _tmpMote = new THREE.Color();
const _tmpPan = new THREE.Color();
const _tmpFoliage = new THREE.Color();
const _tmpHemiGround = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function playCoinChime(isSky: boolean) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isSky ? 660 : 520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(isSky ? 1120 : 880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
    osc.onended = () => ctx.close().catch(() => undefined);
  } catch {
    // Audio optional
  }
}

function getAtmosphereState(mode: AtmosphereMode, autoPhase: number) {
  // Normalized daylight factor: 0 = deep night, 0.5 = golden dusk, 1 = bright day
  let p = autoPhase;
  if (mode === 'day') p = 0.22;
  else if (mode === 'dusk') p = 0.52;
  else if (mode === 'night') p = 0.86;

  // Map circular phase p in [0,1) -> virtual clock hour (6..30)
  const hourFloat = (6 + p * 24) % 24;
  const hh = String(Math.floor(hourFloat)).padStart(2, '0');
  const mm = String(Math.floor((hourFloat % 1) * 60)).padStart(2, '0');

  let phaseKey: 'day' | 'dusk' | 'night' = 'dusk';
  let label = 'Złota godzina';
  let dayW = 0;
  let duskW = 0;
  let nightW = 0;

  if (p < 0.38) {
    // Morning -> Noon -> Afternoon
    const t = Math.sin((p / 0.38) * Math.PI);
    dayW = 0.55 + t * 0.45;
    duskW = 1 - dayW;
    phaseKey = 'day';
    label = p < 0.14 ? 'Poranek' : 'Dzień';
  } else if (p < 0.65) {
    // Golden hour -> Dusk twilight
    const t = (p - 0.38) / 0.27;
    dayW = Math.max(0, 1 - t * 2.2);
    nightW = Math.max(0, (t - 0.55) * 2.1);
    duskW = Math.max(0, 1 - dayW - nightW);
    phaseKey = 'dusk';
    label = t < 0.5 ? 'Złota godzina' : 'Wieczór';
  } else {
    // Night -> Pre-dawn
    const t = (p - 0.65) / 0.35;
    if (t > 0.72) {
      duskW = (t - 0.72) / 0.28;
      nightW = 1 - duskW;
      phaseKey = 'dusk';
      label = 'Świt';
    } else {
      nightW = 0.9;
      duskW = 0.1;
      phaseKey = 'night';
      label = 'Noc';
    }
  }

  return { p, phaseKey, label, timeLabel: `${hh}:${mm}`, dayW, duskW, nightW };
}

export const CityScene: React.FC<CitySceneProps> = ({
  city,
  listings,
  people,
  liveUsers,
  selectedListingId,
  radiusKm,
  travelMode,
  atmosphereMode,
  engineStyle,
  cameraView,
  witcherSense = false,
  walkToZoneTrigger,
  onSelectListing,
  onSelectPerson,
  onPlayerMove,
  onNearbyPersonChange,
  onZoneChange,
  onCollectCoin,
  onAtmosphereChange,
  onMovingChange,
  touchMoveRef,
  resetCameraTrigger,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pinRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const avatarLabelRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const remoteLabelRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const radarCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const compassDegRef = useRef<HTMLSpanElement | null>(null);
  const compassQuestRef = useRef<HTMLDivElement | null>(null);
  const compassFountainRef = useRef<HTMLDivElement | null>(null);
  const compassLabelsRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store dynamic props in refs so the Three.js mount stays 100% stable without teardown
  const listingsRef = useRef(listings);
  const peopleRef = useRef(people);
  const liveUsersRef = useRef(liveUsers);
  const travelModeRef = useRef(travelMode);
  const atmosphereModeRef = useRef(atmosphereMode);
  const engineStyleRef = useRef<GameEngineStyle>(engineStyle);
  const cameraViewRef = useRef<CameraViewMode>(cameraView);
  const witcherSenseRef = useRef(witcherSense);
  const radiusRef = useRef(radiusKm);
  const selectedIdRef = useRef(selectedListingId);
  const onPlayerMoveRef = useRef(onPlayerMove);
  const onNearbyRef = useRef(onNearbyPersonChange);
  const onSelectListingRef = useRef(onSelectListing);
  const onSelectPersonRef = useRef(onSelectPerson);
  const onZoneChangeRef = useRef(onZoneChange);
  const onCollectCoinRef = useRef(onCollectCoin);
  const onAtmosphereChangeRef = useRef(onAtmosphereChange);
  const onMovingChangeRef = useRef(onMovingChange);
  const zoneTriggerRef = useRef<{ zone: CityZone; seq: number } | null>(walkToZoneTrigger);

  useEffect(() => { listingsRef.current = listings; }, [listings]);
  useEffect(() => { peopleRef.current = people; }, [people]);
  useEffect(() => { liveUsersRef.current = liveUsers; }, [liveUsers]);
  useEffect(() => { travelModeRef.current = travelMode; }, [travelMode]);
  useEffect(() => { atmosphereModeRef.current = atmosphereMode; }, [atmosphereMode]);
  useEffect(() => { engineStyleRef.current = engineStyle; }, [engineStyle]);
  useEffect(() => { cameraViewRef.current = cameraView; }, [cameraView]);
  useEffect(() => { witcherSenseRef.current = witcherSense; }, [witcherSense]);
  useEffect(() => { radiusRef.current = radiusKm; }, [radiusKm]);
  useEffect(() => { selectedIdRef.current = selectedListingId; }, [selectedListingId]);
  useEffect(() => { onPlayerMoveRef.current = onPlayerMove; }, [onPlayerMove]);
  useEffect(() => { onNearbyRef.current = onNearbyPersonChange; }, [onNearbyPersonChange]);
  useEffect(() => { onSelectListingRef.current = onSelectListing; }, [onSelectListing]);
  useEffect(() => { onSelectPersonRef.current = onSelectPerson; }, [onSelectPerson]);
  useEffect(() => { onZoneChangeRef.current = onZoneChange; }, [onZoneChange]);
  useEffect(() => { onCollectCoinRef.current = onCollectCoin; }, [onCollectCoin]);
  useEffect(() => { onAtmosphereChangeRef.current = onAtmosphereChange; }, [onAtmosphereChange]);
  useEffect(() => { onMovingChangeRef.current = onMovingChange; }, [onMovingChange]);
  useEffect(() => {
    if (walkToZoneTrigger) zoneTriggerRef.current = walkToZoneTrigger;
  }, [walkToZoneTrigger]);

  const flyTargetRef = useRef<{ x: number; z: number } | null>(null);
  useEffect(() => {
    if (!selectedListingId) return;
    const found = listings.find((l) => l.id === selectedListingId);
    if (found) {
      flyTargetRef.current = { x: found.position.x, z: found.position.z };
    }
  }, [selectedListingId, listings]);

  const resetFlagRef = useRef(0);
  useEffect(() => {
    if (resetCameraTrigger > 0) {
      resetFlagRef.current = resetCameraTrigger;
      flyTargetRef.current = null;
    }
  }, [resetCameraTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = city.theme === 'metropolis' ? 1.18 : 1.14;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(city.fogColor);
    scene.fog = new THREE.FogExp2(city.fogColor, city.theme === 'metropolis' ? 0.014 : 0.015);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 220);
    camera.position.set(0, 11.2, 18.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minPolarAngle = 0.22;
    controls.minDistance = 6;
    controls.maxDistance = 48;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.target.set(0, 1.8, -2.5);
    controls.update();

    const onControlsStart = () => {
      flyTargetRef.current = null;
    };
    controls.addEventListener('start', onControlsStart);

    // Dynamic 3-point lighting rig updated automatically each frame
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffdfae, 1.45);
    keyLight.position.set(16, 26, 18);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -34;
    keyLight.shadow.camera.right = 34;
    keyLight.shadow.camera.top = 34;
    keyLight.shadow.camera.bottom = -42;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-18, 14, -28);
    scene.add(rimLight);

    // Textures & generated digital city/Rynek panoramas
    const textures = createCityTextures(city.theme, renderer.capabilities.getMaxAnisotropy());
    const texLoader = new THREE.TextureLoader();
    const loadedDigitalTextures: THREE.Texture[] = [];

    const skylineUrl =
      city.theme === 'metropolis'
        ? `${import.meta.env.BASE_URL}../src/assets/images/nyc_digital_skyline_1798724686518.jpg`
        : `${import.meta.env.BASE_URL}../src/assets/images/olkusz_rynek_panorama_1798725326460.jpg`;
    const skylineTex = texLoader.load(skylineUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    });
    loadedDigitalTextures.push(skylineTex);

    const rynekBoardTex = texLoader.load(
      `${import.meta.env.BASE_URL}../src/assets/images/rynek_cafe_billboard_1798725326366.jpg`,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      },
    );
    loadedDigitalTextures.push(rynekBoardTex);

    const billboardArtTex = texLoader.load(
      `${import.meta.env.BASE_URL}../src/assets/images/digital_billboard_art_1798724686811.jpg`,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      },
    );
    loadedDigitalTextures.push(billboardArtTex);

    // Track lamp materials & string lights so auto-atmosphere updates them smoothly
    const dynamicBulbMats: THREE.MeshStandardMaterial[] = [];

    // Extended outer ground so world never ends in void
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 260),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.96, metalness: 0.0 }),
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.06;
    outerGround.receiveShadow = true;
    scene.add(outerGround);

    const sidewalkMat = new THREE.MeshStandardMaterial({
      map: textures.sidewalk,
      roughness: 0.88,
      metalness: 0.04,
    });
    const roadMat = new THREE.MeshStandardMaterial({
      map: textures.road,
      roughness: city.theme === 'metropolis' ? 0.56 : 0.64,
      metalness: 0.12,
    });

    // Main approach street (South -> Rynek entrance)
    const roadWidth = city.theme === 'metropolis' ? 9.5 : 8.2;
    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, 38), roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0.005, 11.5);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Cross boulevard separating street traffic and pedestrian Rynek
    const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(58, 6.2), roadMat);
    crossRoad.rotation.x = -Math.PI / 2;
    crossRoad.position.set(0, 0.006, -9.8);
    crossRoad.receiveShadow = true;
    scene.add(crossRoad);

    // Street Left & Right raised sidewalks
    const swWidth = 10;
    const leftSW = new THREE.Mesh(new THREE.BoxGeometry(swWidth, 0.14, 34), sidewalkMat);
    leftSW.position.set(-(roadWidth / 2 + swWidth / 2), 0.02, 10.2);
    leftSW.receiveShadow = true;
    scene.add(leftSW);

    const rightSW = new THREE.Mesh(new THREE.BoxGeometry(swWidth, 0.14, 34), sidewalkMat);
    rightSW.position.set(roadWidth / 2 + swWidth / 2, 0.02, 10.2);
    rightSW.receiveShadow = true;
    scene.add(rightSW);

    // Crosswalk stripes leading directly onto the Rynek
    const stripeMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    for (let i = -3.2; i <= 3.2; i += 0.92) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 3.2), stripeMat);
      s.rotation.x = -Math.PI / 2;
      s.position.set(i, 0.02, -9.8);
      scene.add(s);
    }

    // Animated glowing ground chevron arrows guiding user straight into the Rynek
    const guideArrows: THREE.Mesh[] = [];
    const arrowMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const arrowGeo = new THREE.RingGeometry(0.55, 0.72, 3, 1, -Math.PI * 0.25, Math.PI * 0.5);
    for (const gz of [1.5, -2.5, -6.5, -14.2, -17.5]) {
      const a = new THREE.Mesh(arrowGeo, arrowMat.clone());
      a.rotation.x = -Math.PI / 2;
      a.rotation.z = Math.PI / 2;
      a.position.set(0, 0.05, gz);
      scene.add(a);
      guideArrows.push(a);
    }

    // =====================================================
    // OPEN WALKABLE RYNEK (TOWN SQUARE / PLAZA) z = -13..-37
    // =====================================================
    const rynekMat = new THREE.MeshStandardMaterial({
      map: textures.rynekPlaza,
      roughness: city.theme === 'metropolis' ? 0.58 : 0.72,
      metalness: 0.08,
    });
    const rynekFloor = new THREE.Mesh(new THREE.PlaneGeometry(40, 26), rynekMat);
    rynekFloor.rotation.x = -Math.PI / 2;
    rynekFloor.position.set(0, 0.015, -26);
    rynekFloor.receiveShadow = true;
    scene.add(rynekFloor);

    // Ornate glowing stone ring around center fountain
    const plazaHalo = new THREE.Mesh(
      new THREE.RingGeometry(4.4, 4.75, 64),
      new THREE.MeshBasicMaterial({
        color: city.theme === 'metropolis' ? 0x38bdf8 : 0xfbbf24,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    plazaHalo.rotation.x = -Math.PI / 2;
    plazaHalo.position.set(0, 0.032, -24.5);
    scene.add(plazaHalo);

    // Animated central Rynek Fountain
    const fountain = buildFountainMesh();
    fountain.group.position.set(0, 0, -24.5);
    scene.add(fountain.group);

    // Historic Ratusz / Clock Tower overlooking the North side of the Rynek
    const clockTower = buildClockTower(city.theme === 'metropolis');
    clockTower.group.position.set(0, 0, -40.5);
    scene.add(clockTower.group);
    dynamicBulbMats.push(clockTower.dialMat);

    // Buildings flanking the approach street (stop cleanly at z=-4 to open the Rynek!)
    const facadeMats = textures.buildingFacades.map(
      (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: city.theme === 'metropolis' ? 0.28 : 0.06 }),
    );
    const roofMat = new THREE.MeshStandardMaterial({
      color: city.theme === 'european' ? 0x6b3a2c : 0x1e293b,
      roughness: 0.85,
      metalness: 0.08,
    });

    function addBuilding(bx: number, bz: number, w: number, h: number, d: number, idx: number, awningDir: 'in' | 'south' | 'none') {
      const fMat = facadeMats[idx % facadeMats.length];
      const bGroup = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), fMat);
      body.position.y = h / 2;
      body.castShadow = !isSoftwareGl;
      body.receiveShadow = true;
      bGroup.add(body);

      if (city.theme === 'european') {
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.5, 4), roofMat);
        roof.position.y = h + 1.2;
        roof.rotation.y = Math.PI / 4;
        bGroup.add(roof);
        if (awningDir !== 'none') {
          const awCol = idx % 3 === 0 ? 0x0e7490 : idx % 3 === 1 ? 0xb45309 : 0x9f1239;
          const awning = new THREE.Mesh(
            new THREE.BoxGeometry(awningDir === 'in' ? 0.9 : w * 0.72, 0.22, awningDir === 'in' ? d * 0.72 : 0.9),
            new THREE.MeshStandardMaterial({ color: awCol, roughness: 0.7 }),
          );
          if (awningDir === 'in') {
            awning.position.set(bx < 0 ? w / 2 + 0.35 : -(w / 2 + 0.35), 2.5, 0);
          } else {
            awning.position.set(0, 2.5, d / 2 + 0.35);
          }
          bGroup.add(awning);
        }
      } else {
        const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.85, d * 0.9), roofMat);
        crown.position.y = h + 0.4;
        bGroup.add(crown);
      }

      bGroup.position.set(bx, 0, bz);
      scene.add(bGroup);
    }

    // Approach street buildings
    let bIdx = 0;
    for (const side of [-1, 1]) {
      for (const zPos of [-2.5, 6.5, 15.5, 24.5]) {
        const w = 6.4 + ((bIdx * 7) % 3) * 0.5;
        const d = 7.4;
        const h = city.theme === 'metropolis' ? 14 + ((bIdx * 11) % 16) : 7.4 + ((bIdx * 5) % 4) * 1.4;
        const bx = side * (roadWidth / 2 + 5.8);
        addBuilding(bx, zPos, w, h, d, bIdx, 'in');

        if (city.theme === 'metropolis' && Math.abs(zPos) <= 16) {
          const bbTex = bIdx % 2 === 0 ? billboardArtTex : textures.billboards[bIdx % textures.billboards.length];
          const bb = new THREE.Mesh(
            new THREE.PlaneGeometry(5.6, 2.8),
            new THREE.MeshBasicMaterial({ map: bbTex }),
          );
          bb.position.set(bx - side * (w / 2 + 0.14), 6.5 + (bIdx % 2) * 3.8, zPos);
          bb.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
          scene.add(bb);
        }
        bIdx++;
      }
    }

    // Historic Kamienice townhouses framing West & East edges of the Rynek
    for (const side of [-1, 1]) {
      for (const zPos of [-17.5, -24.5, -31.5, -38.5]) {
        const h = city.theme === 'metropolis' ? 16 + ((bIdx * 7) % 14) : 7.8 + ((bIdx * 3) % 4) * 1.25;
        addBuilding(side * 22.8, zPos, 6.6, h, 6.4, bIdx, 'in');
        bIdx++;
      }
    }

    // North edge flanking townhouses on both sides of the Ratusz Clock Tower
    for (const nx of [-13.5, -8.0, 8.0, 13.5]) {
      const h = city.theme === 'metropolis' ? 18 + (Math.abs(nx) % 6) * 2 : 8.2 + (Math.abs(nx) % 4) * 0.9;
      addBuilding(nx, -41.2, 5.2, h, 5.8, bIdx, 'south');
      bIdx++;
    }

    // Outdoor Café terraces on West & East sides of the Rynek
    const cafeColors = [0xb91c1c, 0x0e7490, 0xd97706, 0x047857];
    const cafeSpots: [number, number, number][] = [
      [-12.5, -18.5, cafeColors[0]],
      [-12.5, -23.0, cafeColors[1]],
      [-12.5, -27.5, cafeColors[2]],
      [-12.5, -32.0, cafeColors[0]],
      [12.5, -18.5, cafeColors[3]],
      [12.5, -23.0, cafeColors[2]],
      [12.5, -27.5, cafeColors[1]],
      [12.5, -32.0, cafeColors[3]],
    ];
    for (const [cx, cz, col] of cafeSpots) {
      const cafe = buildCafeSet(col);
      cafe.position.set(cx, 0.02, cz);
      scene.add(cafe);
    }

    // Market square park benches facing the fountain
    const benchSpecs: [number, number, number][] = [
      [-5.6, -24.5, Math.PI / 2],
      [5.6, -24.5, -Math.PI / 2],
      [0, -18.2, Math.PI],
      [0, -30.8, 0],
    ];
    for (const [bx, bz, rot] of benchSpecs) {
      const bench = buildBench();
      bench.position.set(bx, 0.02, bz);
      bench.rotation.y = rot;
      scene.add(bench);
    }

    // Rynek trees & double-globe lanterns
    const treeMeshes: THREE.Group[] = [];
    const treeFoliageMats: THREE.MeshStandardMaterial[] = [];
    for (const [tx, tz] of [
      [-15.8, -16.0],
      [15.8, -16.0],
      [-15.8, -33.5],
      [15.8, -33.5],
      [-7.8, -33.8],
      [7.8, -33.8],
    ]) {
      const tree = buildTree();
      tree.position.set(tx, 0.02, tz);
      tree.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial && obj.position.y > 1.2) {
          treeFoliageMats.push(obj.material);
        }
      });
      scene.add(tree);
      treeMeshes.push(tree);
    }

    for (const [lx, lz] of [
      [-7.5, -15.5],
      [7.5, -15.5],
      [-7.5, -32.5],
      [7.5, -32.5],
      [-14.8, -24.5],
      [14.8, -24.5],
    ]) {
      const rLamp = buildRynekLamp();
      rLamp.group.position.set(lx, 0.02, lz);
      scene.add(rLamp.group);
      dynamicBulbMats.push(rLamp.bulbMat);
    }

    // Warm string lights over the two Rynek café terraces
    const stringBulbMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    const stringBulbGeo = new THREE.SphereGeometry(0.11, 8, 6);
    for (const sx of [-12.5, 12.5]) {
      for (let z = -17.5; z <= -32.5; z += 1.6) {
        const b = new THREE.Mesh(stringBulbGeo, stringBulbMat);
        b.position.set(sx + Math.sin(z) * 0.4, 3.6 + Math.abs(Math.sin(z * 0.5)) * 0.25, z);
        scene.add(b);
      }
    }

    // Sleek modern glass digital art kiosks flanking the Rynek entrance
    for (const [kx, kz, ry] of [
      [-8.6, -13.4, 0.32],
      [8.6, -13.4, -0.32],
    ]) {
      const kioskFrame = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 2.2, 0.18),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.78, roughness: 0.28 }),
      );
      kioskFrame.position.set(kx, 2.1, kz);
      kioskFrame.rotation.y = ry;
      scene.add(kioskFrame);

      const kioskScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(3.55, 1.95),
        new THREE.MeshBasicMaterial({ map: rynekBoardTex }),
      );
      kioskScreen.position.set(kx + Math.sin(ry) * 0.1, 2.1, kz + Math.cos(ry) * 0.1);
      kioskScreen.rotation.y = ry;
      scene.add(kioskScreen);
    }

    // Curved realistic Rynek / Skyline panorama along the horizon
    const skylineMat = new THREE.MeshBasicMaterial({
      map: skylineTex,
      side: THREE.BackSide,
      fog: false,
      transparent: true,
      opacity: 0.88,
      color: new THREE.Color('#ffffff'),
    });
    const skylineBackdrop = new THREE.Mesh(
      new THREE.CylinderGeometry(72, 72, 34, 48, 1, true, Math.PI * 0.6, Math.PI * 0.8),
      skylineMat,
    );
    skylineBackdrop.position.set(0, 14, -18);
    scene.add(skylineBackdrop);

    // Street lamps & traffic lights along the main avenue
    for (const z of [-3.5, 6.5, 16.5]) {
      for (const side of [-1, 1]) {
        const lamp = buildStreetLamp();
        lamp.position.set(side * (roadWidth / 2 + 0.7), 0.09, z);
        if (side === 1) lamp.rotation.y = Math.PI;
        scene.add(lamp);
      }
    }
    if (city.theme === 'metropolis') {
      const tl1 = buildTrafficLight();
      tl1.position.set(-roadWidth / 2 - 0.6, 0.09, -6.5);
      scene.add(tl1);
      const tl2 = buildTrafficLight();
      tl2.position.set(roadWidth / 2 + 0.6, 0.09, -6.5);
      tl2.rotation.y = Math.PI;
      scene.add(tl2);
    }

    // Radius search visualization ring
    const radiusRing = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1.0, 64),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    radiusRing.rotation.x = -Math.PI / 2;
    radiusRing.position.set(0, 0.03, -2.5);
    scene.add(radiusRing);

    // Floating atmospheric motes (fireflies / golden dusk dust)
    const moteCount = 90;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = (Math.random() - 0.5) * 44;
      motePositions[i * 3 + 1] = 1.2 + Math.random() * 11;
      motePositions[i * 3 + 2] = -38 + Math.random() * 58;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xfde68a,
      size: 0.22,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // Ambient traffic cruising EAST-WEST along the cross boulevard (never hits the Rynek fountain!)
    const vehicles: { group: THREE.Group; laneZ: number; speed: number; x: number }[] = [];
    const crossCars =
      city.theme === 'metropolis'
        ? [
            { color: 0xfbbf24, taxi: true, laneZ: -8.3, x: -16, speed: 6.2 },
            { color: 0xfbbf24, taxi: true, laneZ: -11.2, x: 18, speed: -5.8 },
            { color: 0xe2e8f0, taxi: false, laneZ: -8.3, x: 10, speed: 5.2 },
          ]
        : [
            { color: 0xdc2626, taxi: false, laneZ: -8.4, x: -14, speed: 4.1 },
            { color: 0x334155, taxi: false, laneZ: -11.2, x: 14, speed: -3.8 },
          ];
    for (const c of crossCars) {
      const car = buildVehicleMesh({
        color: c.color,
        isTaxi: c.taxi,
        contactShadow: textures.contactShadow,
      });
      car.position.set(c.x, 0, c.laneZ);
      car.rotation.y = c.speed > 0 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(car);
      vehicles.push({ group: car, laneZ: c.laneZ, speed: c.speed, x: c.x });
    }

    // =====================================================
    // COLLECTIBLE GOLDEN POINTS (STREET, RYNEK & SKY!)
    // =====================================================
    const coinGeo = new THREE.OctahedronGeometry(0.42, 0);
    const groundCoinMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.9,
      roughness: 0.18,
      metalness: 0.85,
    });
    const skyCoinMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.2,
      roughness: 0.12,
      metalness: 0.85,
    });

    interface CoinItem {
      mesh: THREE.Mesh;
      baseY: number;
      x: number;
      z: number;
      isSky: boolean;
      collectedAt: number | null;
      points: number;
    }

    const coinCoords: [number, number, number, boolean][] = [
      // Avenue trail leading to Rynek
      [0, 1.1, 1.2, false],
      [0, 1.1, -3.5, false],
      [0, 1.1, -13.5, false],
      // Rynek fountain ring
      [-4.2, 1.15, -20.5, false],
      [4.2, 1.15, -20.5, false],
      [-4.2, 1.15, -28.5, false],
      [4.2, 1.15, -28.5, false],
      [0, 1.15, -32.2, false],
      // Cafés & corners
      [-10.2, 1.15, -23.0, false],
      [10.2, 1.15, -23.0, false],
      [-9.5, 1.15, -31.5, false],
      [9.5, 1.15, -31.5, false],
      // Sky stars for Lot (Fly) mode!
      [0, 5.9, -24.5, true],
      [-9.0, 5.9, -20.0, true],
      [9.0, 5.9, -20.0, true],
      [-8.5, 6.2, -31.0, true],
      [8.5, 6.2, -31.0, true],
      [0, 5.8, -5.0, true],
    ];
    const coins: CoinItem[] = coinCoords.map(([x, y, z, isSky]) => {
      const m = new THREE.Mesh(coinGeo, isSky ? skyCoinMat : groundCoinMat);
      m.position.set(x, y, z);
      scene.add(m);
      return {
        mesh: m,
        baseY: y,
        x,
        z,
        isSky,
        collectedAt: null,
        points: isSky ? 35 : 15,
      };
    });

    // Player controllable avatar + Drive vehicle + Fly hover ring
    const playerRig = buildAvatarMesh({
      shirtColor: '#06b6d4',
      hairColor: '#1e1b18',
      accentColor: '#f59e0b',
      hasCap: false,
      isPlayer: true,
      contactShadow: textures.contactShadow,
    });
    playerRig.group.position.set(0, 0, 5.2);
    playerRig.group.rotation.y = Math.PI;
    scene.add(playerRig.group);

    // Personal drive convertible car (shown only in `drive` mode!)
    const playerCar = buildVehicleMesh({
      color: 0x06b6d4,
      isTaxi: false,
      contactShadow: textures.contactShadow,
    });
    playerCar.visible = false;
    scene.add(playerCar);

    // Flying glowing levitation ring (shown only in `fly` mode!)
    const flyRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.05, 32),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    flyRing.rotation.x = -Math.PI / 2;
    flyRing.position.y = -0.1;
    flyRing.visible = false;
    playerRig.group.add(flyRing);

    // Ground shadow marker underneath flying avatar
    const flyShadow = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.72, 24),
      new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    flyShadow.rotation.x = -Math.PI / 2;
    flyShadow.position.y = 0.05;
    flyShadow.visible = false;
    scene.add(flyShadow);

    // Community people avatars
    const personRigs = new Map<
      string,
      {
        rig: ReturnType<typeof buildAvatarMesh>;
        person: PersonProfile;
        hitbox: THREE.Mesh;
      }
    >();
    const personHitGeo = new THREE.CylinderGeometry(0.85, 0.85, 2.35, 10);
    const invisibleMat = new THREE.MeshBasicMaterial({ visible: false });
    const listingHitGeo = new THREE.SphereGeometry(1.05, 10, 8);

    function syncPersonRigs() {
      const activeIds = new Set(peopleRef.current.map((p) => p.id));
      for (const [id, entry] of personRigs) {
        if (!activeIds.has(id)) {
          scene.remove(entry.rig.group);
          personRigs.delete(id);
        }
      }
      for (const person of peopleRef.current) {
        if (!personRigs.has(person.id)) {
          const rig = buildAvatarMesh({
            shirtColor: person.shirtColor,
            hairColor: person.hairColor,
            accentColor: person.accentColor,
            hasCap: person.hasCap,
            hasGlasses: person.hasGlasses,
            contactShadow: textures.contactShadow,
          });
          const hitbox = new THREE.Mesh(personHitGeo, invisibleMat);
          hitbox.position.y = 1.15;
          hitbox.userData = { hitType: 'person', personId: person.id };
          rig.group.add(hitbox);

          rig.group.position.set(person.position.x, 0, person.position.z);
          rig.group.rotation.y = person.heading;
          scene.add(rig.group);
          personRigs.set(person.id, { rig, person, hitbox });
        }
      }
    }

    // Dynamic multiplayer WebSocket avatars
    const remoteRigs = new Map<string, ReturnType<typeof buildAvatarMesh>>();

    // Dynamic 3D listing beacons + Witcher Sense glowing ground rings
    const pinMeshMap = new Map<string, THREE.Mesh>();
    const pinHitboxMap = new Map<string, THREE.Mesh>();
    const senseRingMap = new Map<string, THREE.Mesh>();
    const pinGeo = new THREE.ConeGeometry(0.32, 0.72, 16);
    pinGeo.rotateX(Math.PI);
    const senseRingGeo = new THREE.RingGeometry(1.15, 1.55, 32);

    function syncListingMeshes() {
      const activeIds = new Set(listingsRef.current.map((l) => l.id));
      for (const [id, mesh] of pinMeshMap) {
        if (!activeIds.has(id)) {
          scene.remove(mesh);
          (mesh.material as THREE.Material).dispose();
          pinMeshMap.delete(id);
          const hb = pinHitboxMap.get(id);
          if (hb) {
            scene.remove(hb);
            pinHitboxMap.delete(id);
          }
          const sr = senseRingMap.get(id);
          if (sr) {
            scene.remove(sr);
            (sr.material as THREE.Material).dispose();
            senseRingMap.delete(id);
          }
        }
      }
      for (const item of listingsRef.current) {
        if (!pinMeshMap.has(item.id)) {
          const col =
            item.category === 'zlecenia'
              ? 0x06b6d4
              : item.category === 'noclegi'
                ? 0x10b981
                : 0xf59e0b;
          const m = new THREE.Mesh(
            pinGeo,
            new THREE.MeshStandardMaterial({
              color: col,
              emissive: col,
              emissiveIntensity: 0.9,
              roughness: 0.28,
              metalness: 0.3,
            }),
          );
          m.position.set(item.position.x, 2.5, item.position.z);
          scene.add(m);
          pinMeshMap.set(item.id, m);

          const hb = new THREE.Mesh(listingHitGeo, invisibleMat);
          hb.position.set(item.position.x, 2.6, item.position.z);
          hb.userData = { hitType: 'listing', listingId: item.id };
          scene.add(hb);
          pinHitboxMap.set(item.id, hb);

          const sr = new THREE.Mesh(
            senseRingGeo,
            new THREE.MeshBasicMaterial({
              color: 0xfde047,
              transparent: true,
              opacity: 0.65,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          );
          sr.rotation.x = -Math.PI / 2;
          sr.position.set(item.position.x, 0.08, item.position.z);
          sr.visible = false;
          scene.add(sr);
          senseRingMap.set(item.id, sr);
        }
      }
    }

    // Keyboard movement
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => { keys[e.code] = false; };
    const onWindowBlur = () => {
      for (const code of Object.keys(keys)) keys[code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    // Unified tap raycasting (passersby -> listings -> walk/fly/drive to tapped spot)
    const tapRaycaster = new THREE.Raycaster();
    const tapNdc = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const tapHit = new THREE.Vector3();
    let walkTarget: { x: number; z: number } | null = null;
    let downPt = { x: 0, y: 0, t: 0 };

    const tapRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.64, 32),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    tapRing.rotation.x = -Math.PI / 2;
    tapRing.position.y = 0.06;
    tapRing.visible = false;
    scene.add(tapRing);

    // Free mouse/touch look yaw & pitch used by TPP / FPP AAA camera modes
    let lookYaw = Math.PI; // facing North (-Z) toward the Rynek!
    let lookPitch = 0.08;
    let lookDragging = false;
    let lookLastX = 0;
    let lookLastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downPt = { x: e.clientX, y: e.clientY, t: performance.now() };
      const cv = cameraViewRef.current;
      if (cv === 'tpp' || cv === 'fpp') {
        lookDragging = true;
        lookLastX = e.clientX;
        lookLastY = e.clientY;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!lookDragging) return;
      const dx = e.clientX - lookLastX;
      const dy = e.clientY - lookLastY;
      lookLastX = e.clientX;
      lookLastY = e.clientY;
      lookYaw -= dx * 0.0055;
      lookPitch = THREE.MathUtils.clamp(lookPitch - dy * 0.004, -0.45, 0.55);
    };
    const onPointerUp = (e: PointerEvent) => {
      lookDragging = false;
      const dist = Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y);
      const elapsedTap = performance.now() - downPt.t;
      if (dist > 14 || elapsedTap > 420) return;

      const rect = renderer.domElement.getBoundingClientRect();
      tapNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      tapNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      tapRaycaster.setFromCamera(tapNdc, camera);

      const personHitboxes: THREE.Object3D[] = [];
      for (const entry of personRigs.values()) personHitboxes.push(entry.hitbox);
      const personHits = tapRaycaster.intersectObjects(personHitboxes, false);
      if (personHits.length > 0) {
        const pid = String(personHits[0].object.userData.personId || '');
        const found = peopleRef.current.find((p) => p.id === pid);
        if (found) {
          onSelectPersonRef.current(found);
          return;
        }
      }

      const listingHitboxes = Array.from(pinHitboxMap.values());
      const listingHits = tapRaycaster.intersectObjects(listingHitboxes, false);
      if (listingHits.length > 0) {
        const lid = String(listingHits[0].object.userData.listingId || '');
        const found = listingsRef.current.find((l) => l.id === lid);
        if (found) {
          onSelectListingRef.current(found);
          return;
        }
      }

      if (tapRaycaster.ray.intersectPlane(groundPlane, tapHit)) {
        const tx = THREE.MathUtils.clamp(tapHit.x, -17.5, 17.5);
        const tz = THREE.MathUtils.clamp(tapHit.z, -35.5, 18.0);
        walkTarget = { x: tx, z: tz };
        tapRing.position.set(tx, 0.06, tz);
        tapRing.visible = true;
        flyTargetRef.current = null;
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let walkPhase = 0;
    let lastMoveEmit = 0;
    let lastNearbyId: string | null = null;
    let lastResetHandled = 0;
    let lastZoneHandled = 0;
    let currentZone: CityZone = 'street';
    let lastAtmoEmit = 0;
    let lastRadarDraw = 0;
    let wasMoving = false;
    let playerAltY = 0;
    let lastCameraView: CameraViewMode = cameraViewRef.current;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function projectOverlayElement(el: HTMLElement | undefined, wx: number, wy: number, wz: number, cw: number, ch: number) {
      if (!el) return;
      _projVec.set(wx, wy, wz);
      _projVec.project(camera);
      const visible = _projVec.z >= -1 && _projVec.z <= 1 && Math.abs(_projVec.x) <= 1.08 && Math.abs(_projVec.y) <= 1.08;
      if (!visible) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }
      const sx = (_projVec.x * 0.5 + 0.5) * cw;
      const sy = (-_projVec.y * 0.5 + 0.5) * ch;
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      syncListingMeshes();
      syncPersonRigs();

      // =================================================
      // AAA DIGITAL ENGINE + AUTO-UPDATING ATMOSPHERE
      // =================================================
      const activeEngine = engineStyleRef.current;
      const preset = ENGINE_PRESETS[activeEngine];
      const autoPhase = (0.48 + elapsed * 0.018) % 1;
      const atmo = getAtmosphereState(atmosphereModeRef.current, autoPhase);
      const dampAmt = Math.min(1, dt * 3.5);

      if (activeEngine === 'standard') {
        const bgR = _skyDay.r * atmo.dayW + _skyDusk.r * atmo.duskW + _skyNight.r * atmo.nightW;
        const bgG = _skyDay.g * atmo.dayW + _skyDusk.g * atmo.duskW + _skyNight.g * atmo.nightW;
        const bgB = _skyDay.b * atmo.dayW + _skyDusk.b * atmo.duskW + _skyNight.b * atmo.nightW;
        _tmpSky.setRGB(bgR, bgG, bgB);
        (scene.background as THREE.Color).lerp(_tmpSky, dampAmt);
        (scene.fog as THREE.FogExp2).color.copy(scene.background as THREE.Color);
        (scene.fog as THREE.FogExp2).density = THREE.MathUtils.lerp(
          (scene.fog as THREE.FogExp2).density,
          preset.fogDensity,
          dampAmt,
        );

        _tmpKey.setRGB(
          _keyDay.r * atmo.dayW + _keyDusk.r * atmo.duskW + _keyNight.r * atmo.nightW,
          _keyDay.g * atmo.dayW + _keyDusk.g * atmo.duskW + _keyNight.g * atmo.nightW,
          _keyDay.b * atmo.dayW + _keyDusk.b * atmo.duskW + _keyNight.b * atmo.nightW,
        );
        keyLight.color.lerp(_tmpKey, dampAmt);
        keyLight.intensity = THREE.MathUtils.lerp(
          keyLight.intensity,
          0.72 + atmo.dayW * 1.15 + atmo.duskW * 0.65,
          dampAmt,
        );
        const sunAngle = atmo.p * Math.PI * 2;
        keyLight.position.set(Math.cos(sunAngle) * 24, 16 + Math.abs(Math.sin(sunAngle)) * 18, Math.sin(sunAngle) * 18);

        _tmpHemi.setRGB(
          _hemiSkyDay.r * atmo.dayW + _hemiSkyDusk.r * atmo.duskW + _hemiSkyNight.r * atmo.nightW,
          _hemiSkyDay.g * atmo.dayW + _hemiSkyDusk.g * atmo.duskW + _hemiSkyNight.g * atmo.nightW,
          _hemiSkyDay.b * atmo.dayW + _hemiSkyDusk.b * atmo.duskW + _hemiSkyNight.b * atmo.nightW,
        );
        hemi.color.lerp(_tmpHemi, dampAmt);
        hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, 0.55 + atmo.dayW * 0.65 + atmo.duskW * 0.25, dampAmt);
        rimLight.color.lerp(_tmpRim.set('#38bdf8'), dampAmt);
        rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, preset.rimIntensity, dampAmt);

        const lampGlow = 0.45 + atmo.duskW * 1.55 + atmo.nightW * 2.5;
        for (const bm of dynamicBulbMats) bm.emissiveIntensity = lampGlow;
        const panShade = 0.62 + atmo.dayW * 0.38 + atmo.duskW * 0.26;
        _tmpColor.setRGB(panShade, panShade * (0.94 + atmo.duskW * 0.04), panShade * (1.0 + atmo.nightW * 0.14));
        skylineMat.color.lerp(_tmpColor, dampAmt);
        renderer.toneMappingExposure = THREE.MathUtils.lerp(
          renderer.toneMappingExposure,
          1.05 + atmo.dayW * 0.16 + atmo.duskW * 0.08,
          dampAmt,
        );
        moteMat.opacity = 0.25 + atmo.duskW * 0.45 + atmo.nightW * 0.55;
        moteMat.color.lerp(_tmpMote.set(preset.moteHex), dampAmt);
        moteMat.size = THREE.MathUtils.lerp(moteMat.size, preset.moteSize, dampAmt);
      } else {
        // Explicit AAA Engine Grade: GTA V Sunset, Witcher 3 Mist, Far Cry Tropics
        _tmpSky.set(preset.skyHex);
        _tmpFog.set(preset.fogHex);
        (scene.background as THREE.Color).lerp(_tmpSky, dampAmt);
        (scene.fog as THREE.FogExp2).color.lerp(_tmpFog, dampAmt);
        (scene.fog as THREE.FogExp2).density = THREE.MathUtils.lerp(
          (scene.fog as THREE.FogExp2).density,
          preset.fogDensity,
          dampAmt,
        );
        keyLight.color.lerp(_tmpKey.set(preset.keyHex), dampAmt);
        keyLight.intensity = THREE.MathUtils.lerp(keyLight.intensity, preset.keyIntensity, dampAmt);
        const sunTilt = activeEngine === 'gtav' ? 0.32 : activeEngine === 'farcry' ? 1.15 : 0.65;
        keyLight.position.set(
          Math.cos(sunTilt) * 28,
          activeEngine === 'farcry' ? 34 : activeEngine === 'gtav' ? 13 : 19,
          Math.sin(sunTilt) * 18,
        );
        hemi.color.lerp(_tmpHemi.set(preset.hemiSkyHex), dampAmt);
        hemi.groundColor.lerp(_tmpHemiGround.set(preset.hemiGroundHex), dampAmt);
        hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, preset.hemiIntensity, dampAmt);
        rimLight.color.lerp(_tmpRim.set(preset.rimHex), dampAmt);
        rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, preset.rimIntensity, dampAmt);
        for (const bm of dynamicBulbMats) {
          bm.emissiveIntensity = THREE.MathUtils.lerp(bm.emissiveIntensity, preset.lampGlow, dampAmt);
        }
        skylineMat.color.lerp(_tmpPan.set(preset.panoramaTintHex), dampAmt);
        renderer.toneMappingExposure = THREE.MathUtils.lerp(renderer.toneMappingExposure, preset.exposure, dampAmt);
        moteMat.color.lerp(_tmpMote.set(preset.moteHex), dampAmt);
        moteMat.opacity = THREE.MathUtils.lerp(moteMat.opacity, preset.moteOpacity, dampAmt);
        moteMat.size = THREE.MathUtils.lerp(moteMat.size, preset.moteSize, dampAmt);
      }

      // Dynamic wet-asphalt reflection (GTA V!), turquoise fountain water (Far Cry!), foliage tint
      roadMat.roughness = THREE.MathUtils.lerp(roadMat.roughness, preset.roadRoughness, dampAmt);
      roadMat.metalness = THREE.MathUtils.lerp(roadMat.metalness, preset.roadMetalness, dampAmt);
      fountain.waterMat.color.lerp(_tmpWater.set(preset.waterHex), dampAmt);
      _tmpFoliage.set(preset.treeTintHex);
      for (const fm of treeFoliageMats) fm.color.lerp(_tmpFoliage, dampAmt);
      motes.rotation.y = elapsed * (activeEngine === 'witcher' ? 0.045 : 0.015);

      // Dynamic FOV boost when sprinting/driving/flying
      const cv = cameraViewRef.current;
      const targetFov =
        preset.fovBase +
        (travelModeRef.current === 'fly' ? 10 : travelModeRef.current === 'drive' ? 6 : travelModeRef.current === 'run' ? 4 : 0) +
        (cv === 'fpp' ? 6 : 0);
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dampAmt);
        camera.updateProjectionMatrix();
      }

      if (now - lastAtmoEmit > 900) {
        lastAtmoEmit = now;
        onAtmosphereChangeRef.current({
          phaseKey: atmo.phaseKey,
          label: activeEngine === 'standard' ? atmo.label : preset.shortLabel,
          timeLabel: atmo.timeLabel,
        });
      }

      // Animate radius ring, guide arrows & fountain
      const targetScale = 4 + (radiusRef.current / 100) * 18;
      radiusRing.scale.x = THREE.MathUtils.damp(radiusRing.scale.x, targetScale, 5, dt);
      radiusRing.scale.y = radiusRing.scale.x;

      guideArrows.forEach((a, i) => {
        const wave = Math.sin(elapsed * 3.5 - i * 0.8);
        (a.material as THREE.MeshBasicMaterial).opacity = currentZone === 'rynek' ? 0.18 : 0.28 + Math.max(0, wave) * 0.55;
      });

      // Animate Rynek Fountain water jets & ripple
      fountain.ringMesh.scale.setScalar(1 + ((elapsed * 0.65) % 1.05));
      (fountain.ringMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.55 * (1 - ((elapsed * 0.65) % 1.05) / 1.05));
      fountain.waterMat.emissiveIntensity = 0.35 + atmo.nightW * 0.45 + Math.sin(elapsed * 2.5) * 0.08;
      for (const d of fountain.drops) {
        const t = (elapsed * d.speed + d.offset) % 1;
        const r = t * d.radius;
        const y = 1.9 + Math.sin(t * Math.PI) * (d.radius < 0.8 ? 1.1 : 0.65) - t * 1.35;
        d.mesh.position.set(Math.cos(d.angle) * r, Math.max(0.45, y), Math.sin(d.angle) * r);
      }

      // Subtle breeze sway on Rynek trees
      treeMeshes.forEach((tr, i) => {
        tr.rotation.z = Math.sin(elapsed * 1.1 + i * 1.7) * 0.025;
      });

      // Animate listing beacons & Witcher Senses golden rings
      const showSense = activeEngine === 'witcher' || witcherSenseRef.current;
      for (const [id, mesh] of pinMeshMap) {
        const isSel = selectedIdRef.current === id;
        mesh.position.y = (isSel ? 3.05 : 2.55) + Math.sin(elapsed * 2.5 + mesh.position.x) * 0.14;
        mesh.rotation.y += dt * (isSel ? 2.2 : 0.9);
        const s = isSel ? 1.32 : 1.0;
        mesh.scale.setScalar(THREE.MathUtils.damp(mesh.scale.x, s, 8, dt));
        const sr = senseRingMap.get(id);
        if (sr) {
          sr.visible = showSense || isSel;
          if (sr.visible) {
            const pulse = 1 + Math.sin(elapsed * 4.5 + mesh.position.x) * 0.22;
            sr.scale.set(pulse, pulse, 1);
            (sr.material as THREE.MeshBasicMaterial).opacity = isSel ? 0.85 : 0.35 + Math.max(0, Math.sin(elapsed * 3.2)) * 0.42;
          }
        }
      }

      // Animate cross-boulevard traffic
      for (const v of vehicles) {
        v.x += v.speed * dt;
        if (v.speed > 0 && v.x > 26) v.x = -26;
        if (v.speed < 0 && v.x < -26) v.x = 26;
        v.group.position.x = v.x;
      }

      // Handle explicit "Idź na Rynek" / "Wróć na ulicę" trigger
      const zTrig = zoneTriggerRef.current;
      if (zTrig && zTrig.seq > lastZoneHandled) {
        lastZoneHandled = zTrig.seq;
        const destX = 0;
        const destZ = zTrig.zone === 'rynek' ? -17.5 : 4.2;
        const dx = destX - playerRig.group.position.x;
        const dz = destZ - playerRig.group.position.z;
        playerRig.group.position.x = destX;
        playerRig.group.position.z = destZ;
        playerRig.group.rotation.y = zTrig.zone === 'rynek' ? Math.PI : Math.PI;
        camera.position.x += dx;
        camera.position.z += dz;
        controls.target.x += dx;
        controls.target.z += dz;
        walkTarget = null;
        tapRing.visible = false;
        flyTargetRef.current = null;
      }

      // =================================================
      // PLAYER MOBILITY: WALK / RUN / DRIVE / FLY
      // =================================================
      const activeMode = travelModeRef.current;
      let inputX = 0;
      let inputZ = 0;
      if (keys['KeyW'] || keys['ArrowUp']) inputZ -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) inputZ += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) inputX -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) inputX += 1;

      if (Math.abs(touchMoveRef.current.x) > 0.05 || Math.abs(touchMoveRef.current.z) > 0.05) {
        inputX += touchMoveRef.current.x;
        inputZ += touchMoveRef.current.z;
        walkTarget = null;
        tapRing.visible = false;
        flyTargetRef.current = null;
      } else if (Math.hypot(inputX, inputZ) > 0.05) {
        walkTarget = null;
        tapRing.visible = false;
        flyTargetRef.current = null;
      }

      let moveX = 0;
      let moveZ = 0;
      if (Math.hypot(inputX, inputZ) > 0.05) {
        camera.getWorldDirection(_camFwd);
        _camFwd.y = 0;
        if (_camFwd.lengthSq() < 1e-4) _camFwd.set(0, 0, -1);
        _camFwd.normalize();
        _camRight.crossVectors(_camFwd, _worldUp).normalize();
        moveX = _camFwd.x * -inputZ + _camRight.x * inputX;
        moveZ = _camFwd.z * -inputZ + _camRight.z * inputX;
      } else if (walkTarget) {
        const dx = walkTarget.x - playerRig.group.position.x;
        const dz = walkTarget.z - playerRig.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.35) {
          moveX = dx / d;
          moveZ = dz / d;
        } else {
          walkTarget = null;
          tapRing.visible = false;
        }
      }

      if (tapRing.visible) {
        const pulse = 1 + Math.sin(elapsed * 6) * 0.14;
        tapRing.scale.set(pulse, pulse, 1);
      }

      // Altitude transition (fly mode lifts up!)
      const targetAlt = activeMode === 'fly' ? 5.6 : 0;
      const prevAlt = playerAltY;
      playerAltY = THREE.MathUtils.damp(playerAltY, targetAlt, 4.5, dt);
      const deltaAlt = playerAltY - prevAlt;
      playerRig.group.position.y = playerAltY + (activeMode === 'fly' ? Math.sin(elapsed * 3.2) * 0.16 : 0);

      flyRing.visible = activeMode === 'fly';
      flyShadow.visible = activeMode === 'fly';
      flyShadow.position.set(playerRig.group.position.x, 0.05, playerRig.group.position.z);

      const isDriving = activeMode === 'drive';
      playerCar.visible = isDriving;

      const speed =
        activeMode === 'fly'
          ? 18.5
          : activeMode === 'drive'
            ? 15.8
            : activeMode === 'run'
              ? 11.2
              : 5.8;

      let movedDx = 0;
      let movedDz = 0;
      const moving = Math.hypot(moveX, moveZ) > 0.05;
      if (moving !== wasMoving) {
        wasMoving = moving;
        onMovingChangeRef.current?.(moving);
      }

      if (moving) {
        const len = Math.hypot(moveX, moveZ);
        moveX /= len;
        moveZ /= len;
        const prevX = playerRig.group.position.x;
        const prevZ = playerRig.group.position.z;

        let nextX = prevX + moveX * speed * dt;
        let nextZ = THREE.MathUtils.clamp(prevZ + moveZ * speed * dt, -35.8, 19.5);

        // Expand X bounds wide on the Rynek plaza or while flying!
        const xLimit = activeMode === 'fly' || nextZ < -11.0 ? 17.6 : 8.8;
        nextX = THREE.MathUtils.clamp(nextX, -xLimit, xLimit);

        // Smooth fountain basin collision when on the ground
        if (activeMode !== 'fly') {
          const fx = nextX;
          const fz = nextZ + 24.5;
          const fd = Math.hypot(fx, fz);
          const minR = isDriving ? 3.9 : 3.25;
          if (fd < minR && fd > 0.001) {
            nextX = (fx / fd) * minR;
            nextZ = -24.5 + (fz / fd) * minR;
          }
        }

        movedDx = nextX - prevX;
        movedDz = nextZ - prevZ;
        playerRig.group.position.x = nextX;
        playerRig.group.position.z = nextZ;

        const heading = Math.atan2(moveX, moveZ);
        playerRig.group.rotation.y = heading;

        if (isDriving) {
          playerRig.group.position.y = 0.65;
          playerCar.position.set(nextX, 0, nextZ);
          playerCar.rotation.y = heading;
          playerRig.leftLeg.rotation.x = 0;
          playerRig.rightLeg.rotation.x = 0;
          playerRig.leftArm.rotation.x = -0.35;
          playerRig.rightArm.rotation.x = -0.35;
        } else if (activeMode === 'fly') {
          playerRig.leftLeg.rotation.x = -0.35;
          playerRig.rightLeg.rotation.x = -0.25;
          playerRig.leftArm.rotation.x = 0.35;
          playerRig.rightArm.rotation.x = 0.35;
          flyRing.rotation.z = elapsed * 3;
        } else {
          const cadence = activeMode === 'run' ? 17.5 : 11;
          const amp = activeMode === 'run' ? 0.82 : 0.55;
          walkPhase += dt * cadence;
          playerRig.leftLeg.rotation.x = Math.sin(walkPhase) * amp;
          playerRig.rightLeg.rotation.x = -Math.sin(walkPhase) * amp;
          playerRig.leftArm.rotation.x = -Math.sin(walkPhase) * (amp * 0.85);
          playerRig.rightArm.rotation.x = Math.sin(walkPhase) * (amp * 0.85);
        }

        if (now - lastMoveEmit > 160) {
          lastMoveEmit = now;
          onPlayerMoveRef.current({
            x: Number(nextX.toFixed(2)),
            z: Number(nextZ.toFixed(2)),
            heading: Number(heading.toFixed(2)),
          });
        }
      } else {
        if (isDriving) {
          playerRig.group.position.y = 0.65;
          playerCar.position.set(playerRig.group.position.x, 0, playerRig.group.position.z);
          playerCar.rotation.y = playerRig.group.rotation.y;
        } else if (activeMode === 'fly') {
          flyRing.rotation.z = elapsed * 1.8;
        } else {
          playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(playerRig.leftLeg.rotation.x, 0, 10, dt);
          playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(playerRig.rightLeg.rotation.x, 0, 10, dt);
          playerRig.leftArm.rotation.x = THREE.MathUtils.damp(playerRig.leftArm.rotation.x, 0, 10, dt);
          playerRig.rightArm.rotation.x = THREE.MathUtils.damp(playerRig.rightArm.rotation.x, 0, 10, dt);
        }
      }

      // Detect entering/leaving Rynek!
      const nextZone: CityZone = playerRig.group.position.z < -12.5 ? 'rynek' : 'street';
      if (nextZone !== currentZone) {
        currentZone = nextZone;
        onZoneChangeRef.current(nextZone);
      }

      // Animate & check golden point coins (ground + sky!)
      for (const coin of coins) {
        if (coin.collectedAt !== null) {
          if (elapsed - coin.collectedAt > 26) {
            coin.collectedAt = null;
            coin.mesh.visible = true;
          }
          continue;
        }
        coin.mesh.rotation.y += dt * (coin.isSky ? 2.4 : 1.8);
        coin.mesh.position.y = coin.baseY + Math.sin(elapsed * 3.0 + coin.x) * 0.22;

        const distXZ = Math.hypot(
          playerRig.group.position.x - coin.x,
          playerRig.group.position.z - coin.z,
        );
        const distY = Math.abs(playerRig.group.position.y + 0.9 - coin.baseY);
        const collectR = isDriving ? 2.4 : 1.9;
        if (distXZ < collectR && distY < 2.2) {
          coin.collectedAt = elapsed;
          coin.mesh.visible = false;
          playCoinChime(coin.isSky);
          onCollectCoinRef.current(coin.points, coin.isSky);
        }
      }

      // Sync remote multiplayer avatars
      const presentIds = new Set<string>();
      for (const u of liveUsersRef.current) {
        if (u.cityId !== city.id) continue;
        presentIds.add(u.id);
        let rig = remoteRigs.get(u.id);
        if (!rig) {
          rig = buildAvatarMesh({
            shirtColor: u.shirtColor || '#38bdf8',
            hairColor: '#1f2937',
            accentColor: '#38bdf8',
            contactShadow: textures.contactShadow,
          });
          scene.add(rig.group);
          remoteRigs.set(u.id, rig);
        }
        rig.group.position.x = THREE.MathUtils.damp(rig.group.position.x, u.x, 8, dt);
        rig.group.position.z = THREE.MathUtils.damp(rig.group.position.z, u.z, 8, dt);
        rig.group.rotation.y = u.heading;
      }
      for (const [id, rig] of remoteRigs) {
        if (!presentIds.has(id)) {
          scene.remove(rig.group);
          remoteRigs.delete(id);
        }
      }

      // Idle animation on passersby + proximity detection
      let nearest: PersonProfile | null = null;
      let minDist = 4.8;
      for (const { rig, person } of personRigs.values()) {
        rig.leftArm.rotation.z = Math.sin(elapsed * 1.4 + person.position.x) * 0.04;
        rig.rightArm.rotation.z = -Math.sin(elapsed * 1.4 + person.position.x) * 0.04;
        const d = Math.hypot(
          playerRig.group.position.x - person.position.x,
          playerRig.group.position.z - person.position.z,
        );
        if (d < minDist) {
          minDist = d;
          nearest = person;
        }
      }
      const nearId = nearest?.id ?? null;
      if (nearId !== lastNearbyId) {
        lastNearbyId = nearId;
        onNearbyRef.current(nearest);
      }

      // AAA Camera Mode Controller (Orbit | TPP GTA V/Witcher | FPP Far Cry | TopDown GTA 1)
      if (cv !== lastCameraView) {
        lastCameraView = cv;
        controls.enabled = cv === 'orbit';
        if (cv === 'tpp' || cv === 'fpp') {
          lookYaw = playerRig.group.rotation.y;
          lookPitch = cv === 'fpp' ? 0.04 : 0.16;
        }
        flyTargetRef.current = null;
      }

      // Hide own avatar body in FPP so eye camera never clips inside mesh
      playerRig.group.visible = cv !== 'fpp';

      if (resetFlagRef.current > lastResetHandled) {
        lastResetHandled = resetFlagRef.current;
        lookYaw = Math.PI;
        lookPitch = cv === 'fpp' ? 0.04 : 0.16;
        camera.position.set(playerRig.group.position.x, 11.2 + playerAltY, playerRig.group.position.z + 13.5);
        controls.target.set(playerRig.group.position.x, 1.8 + playerAltY, playerRig.group.position.z - 2.0);
        flyTargetRef.current = null;
      }

      const px = playerRig.group.position.x;
      const py = playerRig.group.position.y;
      const pz = playerRig.group.position.z;

      if (cv === 'tpp') {
        const backDist = activeMode === 'fly' ? 11.2 : activeMode === 'drive' ? 8.8 : 6.2;
        const heightOff = activeMode === 'fly' ? 4.4 : activeMode === 'drive' ? 3.4 : 2.95;
        const goalX = px - Math.sin(lookYaw) * backDist;
        const goalZ = pz - Math.cos(lookYaw) * backDist;
        const goalY = py + heightOff + Math.sin(lookPitch) * 3.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, goalX, 8, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, Math.max(1.2, goalY), 8, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, goalZ, 8, dt);
        const targetX = px + Math.sin(lookYaw) * 5.0;
        const targetZ = pz + Math.cos(lookYaw) * 5.0;
        const targetY = py + 1.5 - Math.sin(lookPitch) * 2.2;
        controls.target.set(targetX, targetY, targetZ);
        camera.lookAt(targetX, targetY, targetZ);
        // Smoothly align facing with camera while steering forward
        if (moving && !lookDragging && Math.abs(inputZ) > 0.2) {
          const desired = Math.atan2(moveX, moveZ);
          let diff = desired - lookYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          lookYaw += diff * Math.min(1, dt * 1.6);
        }
      } else if (cv === 'fpp') {
        const eyeY = activeMode === 'fly' ? py + 1.6 : isDriving ? 1.42 : 1.68;
        camera.position.set(px, eyeY, pz);
        const lx = px + Math.sin(lookYaw) * Math.cos(lookPitch) * 12;
        const ly = eyeY + Math.sin(lookPitch) * 12;
        const lz = pz + Math.cos(lookYaw) * Math.cos(lookPitch) * 12;
        controls.target.set(lx, ly, lz);
        camera.lookAt(lx, ly, lz);
      } else if (cv === 'topdown') {
        const alt = activeMode === 'fly' ? 30 : activeMode === 'drive' ? 24 : 20;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, px, 7, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, alt + py, 6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, pz + 4.2, 7, dt);
        controls.target.set(px, py, pz - 0.5);
        camera.lookAt(px, py, pz - 0.5);
      } else {
        // Classic OrbitControls delta-follow
        controls.enabled = true;
        if (movedDx !== 0 || movedDz !== 0 || Math.abs(deltaAlt) > 0.0005) {
          camera.position.x += movedDx;
          camera.position.z += movedDz;
          camera.position.y += deltaAlt * 0.85;
          controls.target.x += movedDx;
          controls.target.z += movedDz;
          controls.target.y += deltaAlt;
        } else if (flyTargetRef.current) {
          const tx = flyTargetRef.current.x;
          const tz = flyTargetRef.current.z;
          _camGoal.set(tx * 0.65, 8.6, tz + 12.8);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, tx, 5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, 1.8, 5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, tz, 5, dt);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 4, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 4, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 4, dt);
          if (Math.hypot(camera.position.x - _camGoal.x, camera.position.z - _camGoal.z) < 0.25) {
            flyTargetRef.current = null;
          }
        }
        controls.update();
      }

      renderer.render(scene, camera);

      const cw = container?.clientWidth || window.innerWidth;
      const ch = container?.clientHeight || window.innerHeight;
      for (const item of listingsRef.current) {
        const el = pinRefs.current.get(item.id);
        projectOverlayElement(el, item.position.x, 3.35, item.position.z, cw, ch);
      }
      for (const person of peopleRef.current) {
        const el = avatarLabelRefs.current.get(person.id);
        projectOverlayElement(el, person.position.x, 2.15, person.position.z, cw, ch);
      }
      for (const u of liveUsersRef.current) {
        if (u.cityId !== city.id) continue;
        const el = remoteLabelRefs.current.get(u.id);
        const rig = remoteRigs.get(u.id);
        if (rig) projectOverlayElement(el, rig.group.position.x, 2.25, rig.group.position.z, cw, ch);
      }

      // Update tactical top compass bar (Far Cry / Witcher 3 style)
      camera.getWorldDirection(_camFwd);
      const camHeadingDeg = ((Math.atan2(_camFwd.x, -_camFwd.z) * 180) / Math.PI + 360) % 360;
      if (compassDegRef.current) {
        compassDegRef.current.textContent = `${String(Math.round(camHeadingDeg)).padStart(3, '0')}°`;
      }
      const updateCompassMarker = (el: HTMLDivElement | null, wx: number, wz: number) => {
        if (!el) return;
        const bearing = ((Math.atan2(wx - px, -(wz - pz)) * 180) / Math.PI + 360) % 360;
        let delta = bearing - camHeadingDeg;
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;
        const pct = 50 + (delta / 90) * 48;
        el.style.opacity = Math.abs(delta) <= 82 ? '1' : '0';
        el.style.left = `${Math.max(4, Math.min(96, pct)).toFixed(1)}%`;
      };
      if (compassLabelsRef.current) {
        const cardinals = [
          { deg: 0, el: compassLabelsRef.current.children[0] as HTMLElement },
          { deg: 90, el: compassLabelsRef.current.children[1] as HTMLElement },
          { deg: 180, el: compassLabelsRef.current.children[2] as HTMLElement },
          { deg: 270, el: compassLabelsRef.current.children[3] as HTMLElement },
        ];
        for (const c of cardinals) {
          if (!c.el) continue;
          let delta = c.deg - camHeadingDeg;
          if (delta > 180) delta -= 360;
          if (delta < -180) delta += 360;
          c.el.style.opacity = Math.abs(delta) <= 84 ? '1' : '0';
          c.el.style.left = `${(50 + (delta / 90) * 48).toFixed(1)}%`;
        }
      }
      updateCompassMarker(compassFountainRef.current, 0, -24.5);
      // Nearest active listing/contract marker
      let nearestL = listingsRef.current[0] ?? null;
      if (selectedIdRef.current) {
        nearestL = listingsRef.current.find((l) => l.id === selectedIdRef.current) ?? nearestL;
      } else if (listingsRef.current.length > 1) {
        let best = Infinity;
        for (const l of listingsRef.current) {
          const d = Math.hypot(l.position.x - px, l.position.z - pz);
          if (d < best) {
            best = d;
            nearestL = l;
          }
        }
      }
      if (nearestL) updateCompassMarker(compassQuestRef.current, nearestL.position.x, nearestL.position.z);
      else if (compassQuestRef.current) compassQuestRef.current.style.opacity = '0';

      // Draw crisp GTA V Online corner radar minimap (~15 Hz)
      if (now - lastRadarDraw > 66 && radarCanvasRef.current) {
        lastRadarDraw = now;
        const rCtx = radarCanvasRef.current.getContext('2d');
        if (rCtx) {
          const size = radarCanvasRef.current.width;
          const half = size / 2;
          const scale = 2.15;
          rCtx.clearRect(0, 0, size, size);

          rCtx.save();
          rCtx.beginPath();
          rCtx.arc(half, half, half - 2, 0, Math.PI * 2);
          rCtx.clip();

          // Background tinted by active game engine
          rCtx.fillStyle = activeEngine === 'witcher' ? '#141e19' : activeEngine === 'farcry' ? '#0e293b' : '#0b1424';
          rCtx.fillRect(0, 0, size, size);

          // Rotate minimap slightly in TPP/FPP or keep north-up in Orbit/TopDown
          const toMap = (wx: number, wz: number) => ({
            mx: half + (wx - px) * scale,
            my: half + (wz - pz) * scale,
          });

          // Street & Rynek plaza geometry
          const ry = toMap(-20, -39);
          rCtx.fillStyle = 'rgba(148,163,184,0.22)';
          rCtx.fillRect(ry.mx, ry.my, 40 * scale, 26 * scale);
          const rd = toMap(-4.2, -9.8);
          rCtx.fillStyle = 'rgba(71,85,105,0.55)';
          rCtx.fillRect(rd.mx, rd.my, 8.4 * scale, 32 * scale);
          const cr = toMap(-28, -12.8);
          rCtx.fillRect(cr.mx, cr.my, 56 * scale, 6 * scale);

          // Fountain circle
          const ft = toMap(0, -24.5);
          rCtx.fillStyle = preset.waterHex;
          rCtx.beginPath();
          rCtx.arc(ft.mx, ft.my, 3.2 * scale, 0, Math.PI * 2);
          rCtx.fill();

          // Uncollected golden stars
          rCtx.fillStyle = '#fde047';
          for (const coin of coins) {
            if (coin.collectedAt !== null) continue;
            const c = toMap(coin.x, coin.z);
            rCtx.fillRect(c.mx - 1.5, c.my - 1.5, 3, 3);
          }

          // NPC passersby (cyan dots)
          rCtx.fillStyle = '#38bdf8';
          for (const person of peopleRef.current) {
            const p = toMap(person.position.x, person.position.z);
            rCtx.beginPath();
            rCtx.arc(p.mx, p.my, 2.5, 0, Math.PI * 2);
            rCtx.fill();
          }

          // Remote ONLINE players (emerald pulsing dots!)
          rCtx.fillStyle = '#34d399';
          for (const u of liveUsersRef.current) {
            if (u.cityId !== city.id) continue;
            const p = toMap(u.x, u.z);
            rCtx.beginPath();
            rCtx.arc(p.mx, p.my, 3.5, 0, Math.PI * 2);
            rCtx.fill();
          }

          // Listings / Contracts (amber diamonds)
          for (const l of listingsRef.current) {
            const p = toMap(l.position.x, l.position.z);
            rCtx.fillStyle = l.id === selectedIdRef.current ? '#ffffff' : '#f59e0b';
            rCtx.beginPath();
            rCtx.moveTo(p.mx, p.my - 4);
            rCtx.lineTo(p.mx + 4, p.my);
            rCtx.lineTo(p.mx, p.my + 4);
            rCtx.lineTo(p.mx - 4, p.my);
            rCtx.closePath();
            rCtx.fill();
          }

          // Player vision cone + arrow at center
          const coneAng = Math.atan2(_camFwd.x, -_camFwd.z) - Math.PI / 2;
          rCtx.fillStyle = `${preset.radarAccent}33`;
          rCtx.beginPath();
          rCtx.moveTo(half, half);
          rCtx.arc(half, half, 26, coneAng - 0.45, coneAng + 0.45);
          rCtx.closePath();
          rCtx.fill();

          rCtx.save();
          rCtx.translate(half, half);
          rCtx.rotate(Math.atan2(_camFwd.x, -_camFwd.z));
          rCtx.fillStyle = '#f8fafc';
          rCtx.strokeStyle = '#0f172a';
          rCtx.lineWidth = 1.5;
          rCtx.beginPath();
          rCtx.moveTo(0, -6.5);
          rCtx.lineTo(4.8, 5);
          rCtx.lineTo(0, 2.5);
          rCtx.lineTo(-4.8, 5);
          rCtx.closePath();
          rCtx.fill();
          rCtx.stroke();
          rCtx.restore();

          rCtx.restore();
        }
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      personHitGeo.dispose();
      listingHitGeo.dispose();
      pinGeo.dispose();
      senseRingGeo.dispose();
      invisibleMat.dispose();
      coinGeo.dispose();
      groundCoinMat.dispose();
      skyCoinMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      arrowGeo.dispose();
      stringBulbGeo.dispose();
      stringBulbMat.dispose();
      textures.road.dispose();
      textures.sidewalk.dispose();
      textures.rynekPlaza.dispose();
      textures.contactShadow.dispose();
      textures.buildingFacades.forEach((t) => t.dispose());
      textures.billboards.forEach((t) => t.dispose());
      loadedDigitalTextures.forEach((t) => t.dispose());
      envRT.dispose();
      renderer.dispose();
    };
  }, [city.id, city.fogColor, city.theme]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-white/95 touch-none">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/95 p-6 text-center">
          <div className="max-w-sm space-y-2">
            <MapPin className="mx-auto h-8 w-8 text-emerald-700" />
            <p className="text-base font-semibold text-slate-900">Widok 3D jest chwilowo niedostępny</p>
            <p className="text-sm text-slate-600">
              Możesz nadal przeglądać ogłoszenia, filtrować okolice i rozmawiać z tłumaczeniem na żywo.
            </p>
          </div>
        </div>
      )}

      {/* Projected 3D DOM Pins Layer */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {listings.map((item) => {
          const isSelected = selectedListingId === item.id;
          const colorClass =
            item.category === 'zlecenia'
              ? 'border-emerald-400/70 bg-white/95 text-emerald-50'
              : item.category === 'noclegi'
                ? 'border-emerald-400/70 bg-white/95 text-emerald-50'
                : 'border-amber-400/70 bg-[#23190a]/92 text-amber-50';

          const Icon =
            item.category === 'zlecenia'
              ? Briefcase
              : item.category === 'noclegi'
                ? Home
                : Bus;

          return (
            <button
              key={item.id}
              type="button"
              ref={(el) => {
                if (el) pinRefs.current.set(item.id, el);
                else pinRefs.current.delete(item.id);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onSelectListing(item);
              }}
              style={{ opacity: 0, left: 0, top: 0, willChange: 'transform, opacity' }}
              className={`group absolute flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-left shadow-lg touch-manipulation transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${colorClass} ${
                isSelected ? 'ring-2 ring-white/80' : 'hover:border-white/80'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <div className="min-w-0">
                <div className="max-w-[145px] truncate text-[11px] font-semibold leading-tight">
                  {item.title}
                </div>
                <div className="font-mono text-[10px] text-slate-700 tabular-nums leading-tight">
                  {item.price} {item.currency} · {item.distanceKm.toFixed(1)} km
                </div>
              </div>
            </button>
          );
        })}

        {people.map((person) => (
          <button
            key={person.id}
            type="button"
            ref={(el) => {
              if (el) avatarLabelRefs.current.set(person.id, el);
              else avatarLabelRefs.current.delete(person.id);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPerson(person);
            }}
            style={{ opacity: 0, left: 0, top: 0, willChange: 'transform, opacity' }}
            className="absolute flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-400/55 bg-white/95 px-2.5 py-1.5 text-[11px] font-semibold text-slate-900 shadow-lg touch-manipulation transition-colors hover:border-amber-400 hover:text-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <MessageSquare className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
            <span className="whitespace-nowrap">{person.name}</span>
            <span className="font-mono text-[10px] text-amber-700 uppercase">· Czat</span>
          </button>
        ))}

        {/* Remote Online Multiplayer Player Nameplates (GTA V Online feel) */}
        {liveUsers
          .filter((u) => u.cityId === city.id)
          .map((u) => (
            <div
              key={`rem-${u.id}`}
              ref={(el) => {
                if (el) remoteLabelRefs.current.set(u.id, el);
                else remoteLabelRefs.current.delete(u.id);
              }}
              style={{ opacity: 0, left: 0, top: 0, willChange: 'transform, opacity' }}
              className="pointer-events-none absolute flex items-center gap-1 rounded-full border border-emerald-400/60 bg-white/95 px-2 py-0.5 text-[10px] font-bold text-emerald-800 shadow-lg"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className="whitespace-nowrap">{u.name}</span>
            </div>
          ))}
      </div>

      {/* Subtle Far Cry / FPP center reticle dot */}
      {cameraView === 'fpp' && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
          <div className="h-1.5 w-1.5 rounded-full border border-slate-950 bg-emerald-300 shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
        </div>
      )}

      {/* Witcher 3 / Far Cry Tactical Top Compass Bar */}
      <div className="pointer-events-none absolute left-1/2 top-[224px] z-20 hidden w-[min(360px,78vw)] -translate-x-1/2 flex-col items-center gap-0.5 sm:flex md:top-[140px]">
        <div className="relative h-6 w-full overflow-hidden rounded-full border border-emerald-100 bg-white/95 shadow-lg">
          <div ref={compassLabelsRef} className="relative h-full w-full text-[10px] font-bold tracking-wider text-slate-700">
            <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-amber-700">N</span>
            <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2">E</span>
            <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2">S</span>
            <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2">W</span>
          </div>
          {/* Rynek Fountain Marker */}
          <div
            ref={compassFountainRef}
            className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(34,211,238,0.9)]"
            style={{ opacity: 0 }}
          />
          {/* Active Quest / Contract Diamond */}
          <div
            ref={compassQuestRef}
            className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-slate-950 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.95)]"
            style={{ opacity: 0 }}
          />
          <div className="absolute left-1/2 top-0 h-1.5 w-0.5 -translate-x-1/2 bg-white" />
        </div>
        <div className="flex items-center gap-2 rounded-md bg-white/95 px-2 py-0.5 text-[10px] font-mono text-slate-700 tabular-nums">
          <span ref={compassDegRef}>000°</span>
          <span>·</span>
          <span className="font-sans font-semibold text-amber-700">{ENGINE_PRESETS[engineStyle].questLabel}</span>
        </div>
      </div>

      {/* GTA V Online Style Live Radar Minimap */}
      <div className="pointer-events-none absolute left-3 top-[224px] z-20 hidden flex-col items-center gap-1 md:left-6 md:top-[16px] sm:flex">
        <div
          className="relative h-[108px] w-[108px] overflow-hidden rounded-full border-2 shadow-[0_6px_24px_rgba(0,0,0,0.65)]"
          style={{ borderColor: ENGINE_PRESETS[engineStyle].radarAccent }}
        >
          <canvas ref={radarCanvasRef} width={116} height={116} className="h-full w-full" />
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-emerald-100 bg-white/95 px-2 py-0.5 text-[9px] font-bold tracking-wide text-slate-800 shadow-lg">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span>ONLINE {1 + liveUsers.filter((u) => u.cityId === city.id).length}</span>
        </div>
      </div>
    </div>
  );
};
