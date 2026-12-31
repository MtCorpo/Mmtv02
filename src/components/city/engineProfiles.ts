import type { CameraViewMode, GameEngineStyle } from '../../types';

export interface EnginePreset {
  id: GameEngineStyle;
  label: string;
  shortLabel: string;
  tagline: string;
  accentHex: string;
  badgeClass: string;
  skyHex: string;
  fogHex: string;
  fogDensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  keyHex: string;
  keyIntensity: number;
  rimHex: string;
  rimIntensity: number;
  exposure: number;
  roadRoughness: number;
  roadMetalness: number;
  moteHex: string;
  moteSize: number;
  moteOpacity: number;
  lampGlow: number;
  fovBase: number;
  waterHex: string;
  treeTintHex: string;
  panoramaTintHex: string;
  radarAccent: string;
  /** Subtle CSS grading applied over real satellite tiles in GTA 1 Live map view */
  mapFilter: string;
  mapTintOverlay: string;
  /** Default camera suggested when switching into this engine */
  suggestedCamera: CameraViewMode;
  questLabel: string;
}

export const ENGINE_PRESETS: Record<GameEngineStyle, EnginePreset> = {
  gtav: {
    id: 'gtav',
    label: 'GTA V Online',
    shortLabel: 'GTA V',
    tagline: 'Zachód słońca · Mokry asfalt · Kamera TPP',
    accentHex: '#f59e0b',
    badgeClass: 'border-amber-400/70 bg-amber-500 text-slate-950',
    skyHex: '#2f2042',
    fogHex: '#4b2a47',
    fogDensity: 0.014,
    hemiSkyHex: '#fdba74',
    hemiGroundHex: '#1e1b4b',
    hemiIntensity: 0.95,
    keyHex: '#ff9e68',
    keyIntensity: 1.95,
    rimHex: '#22d3ee',
    rimIntensity: 1.05,
    exposure: 1.24,
    roadRoughness: 0.28,
    roadMetalness: 0.34,
    moteHex: '#fb923c',
    moteSize: 0.24,
    moteOpacity: 0.55,
    lampGlow: 2.3,
    fovBase: 56,
    waterHex: '#0ea5e9',
    treeTintHex: '#84a98c',
    panoramaTintHex: '#f4c7b8',
    radarAccent: '#f59e0b',
    mapFilter: 'saturate(1.22) contrast(1.08)',
    mapTintOverlay: 'linear-gradient(180deg, rgba(251,146,60,0.12) 0%, rgba(15,23,42,0.08) 100%)',
    suggestedCamera: 'tpp',
    questLabel: 'Zlecenie',
  },
  witcher: {
    id: 'witcher',
    label: 'Wiedźmin 3',
    shortLabel: 'Wiedźmin',
    tagline: 'Mistyczna mgła · Świetliki · Zmysły Wiedźmina',
    accentHex: '#eab308',
    badgeClass: 'border-yellow-300/70 bg-yellow-500 text-slate-950',
    skyHex: '#141f21',
    fogHex: '#1d2b26',
    fogDensity: 0.025,
    hemiSkyHex: '#99f6e4',
    hemiGroundHex: '#1c1917',
    hemiIntensity: 0.72,
    keyHex: '#fbbf24',
    keyIntensity: 1.25,
    rimHex: '#34d399',
    rimIntensity: 0.85,
    exposure: 1.12,
    roadRoughness: 0.78,
    roadMetalness: 0.05,
    moteHex: '#fde047',
    moteSize: 0.34,
    moteOpacity: 0.88,
    lampGlow: 2.75,
    fovBase: 52,
    waterHex: '#0d9488',
    treeTintHex: '#4d7c0f',
    panoramaTintHex: '#99a89d',
    radarAccent: '#fde047',
    mapFilter: 'sepia(0.28) contrast(1.12) brightness(0.9) saturate(0.92)',
    mapTintOverlay: 'radial-gradient(circle, rgba(253,224,71,0.04) 20%, rgba(17,24,22,0.34) 100%)',
    suggestedCamera: 'tpp',
    questLabel: 'Kontrakt',
  },
  farcry: {
    id: 'farcry',
    label: 'Far Cry',
    shortLabel: 'Far Cry',
    tagline: 'Tropikalne słońce · Z oczu (FPP) · Kompas',
    accentHex: '#06b6d4',
    badgeClass: 'border-cyan-300/70 bg-cyan-500 text-slate-950',
    skyHex: '#38bdf8',
    fogHex: '#7dd3fc',
    fogDensity: 0.009,
    hemiSkyHex: '#e0f2fe',
    hemiGroundHex: '#365314',
    hemiIntensity: 1.28,
    keyHex: '#fffbeb',
    keyIntensity: 2.25,
    rimHex: '#2dd4bf',
    rimIntensity: 0.8,
    exposure: 1.26,
    roadRoughness: 0.62,
    roadMetalness: 0.08,
    moteHex: '#fef08a',
    moteSize: 0.22,
    moteOpacity: 0.62,
    lampGlow: 0.45,
    fovBase: 62,
    waterHex: '#06b6d4',
    treeTintHex: '#65a30d',
    panoramaTintHex: '#ffffff',
    radarAccent: '#22d3ee',
    mapFilter: 'saturate(1.38) contrast(1.06) brightness(1.04)',
    mapTintOverlay: 'linear-gradient(180deg, rgba(6,182,212,0.10) 0%, rgba(254,240,138,0.06) 100%)',
    suggestedCamera: 'fpp',
    questLabel: 'Cel',
  },
  standard: {
    id: 'standard',
    label: 'Klasyczny 3D',
    shortLabel: 'Auto 3D',
    tagline: 'Cykl dnia i nocy · Swobodna kamera',
    accentHex: '#94a3b8',
    badgeClass: 'border-slate-300/70 bg-slate-100 text-slate-950',
    skyHex: '#1c2a49',
    fogHex: '#121d33',
    fogDensity: 0.015,
    hemiSkyHex: '#93c5fd',
    hemiGroundHex: '#1e293b',
    hemiIntensity: 0.85,
    keyHex: '#ffdfae',
    keyIntensity: 1.45,
    rimHex: '#38bdf8',
    rimIntensity: 0.65,
    exposure: 1.14,
    roadRoughness: 0.64,
    roadMetalness: 0.12,
    moteHex: '#fde68a',
    moteSize: 0.22,
    moteOpacity: 0.5,
    lampGlow: 1.5,
    fovBase: 50,
    waterHex: '#0284c7',
    treeTintHex: '#ffffff',
    panoramaTintHex: '#ffffff',
    radarAccent: '#22d3ee',
    mapFilter: 'none',
    mapTintOverlay: 'none',
    suggestedCamera: 'orbit',
    questLabel: 'Zlecenie',
  },
};

export const ENGINE_ORDER: GameEngineStyle[] = ['gtav', 'witcher', 'farcry', 'standard'];

export const CAMERA_MODES: { id: CameraViewMode; label: string; hint: string }[] = [
  { id: 'tpp', label: 'TPP', hint: 'Zza pleców (GTA V / Wiedźmin)' },
  { id: 'fpp', label: 'FPP', hint: 'Z oczu bohatera (Far Cry)' },
  { id: 'topdown', label: 'Góra', hint: 'Widok z lotu ptaka (GTA 1)' },
  { id: 'orbit', label: 'Orbit', hint: 'Swobodna kamera 3D' },
];
