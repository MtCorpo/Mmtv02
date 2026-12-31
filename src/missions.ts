import type { CityId, PlayerProgress, TravelMode } from './types';

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  rewardPts: number;
  target: number;
  getValue: (p: PlayerProgress) => number;
  jumpTo?: { cityId?: CityId; zone?: 'rynek' | 'street'; mode?: TravelMode; action?: 'globe' | 'chat' };
  actionLabel?: string;
}

export const MISSIONS: MissionDef[] = [
  {
    id: 'm-rynek',
    title: 'Spacer po Rynku',
    description: 'Przejdź główną ulicą prosto na Rynek pod fontannę.',
    rewardPts: 60,
    target: 1,
    getValue: (p) => (p.visitedRynek ? 1 : 0),
    jumpTo: { zone: 'rynek', mode: 'walk' },
    actionLabel: 'Idź na Rynek',
  },
  {
    id: 'm-coins-5',
    title: 'Zbieracz energii',
    description: 'Zbierz 5 złotych punktów rozrzuconych po ulicy i Rynku.',
    rewardPts: 80,
    target: 5,
    getValue: (p) => Math.min(5, p.coinsCollected),
    jumpTo: { zone: 'rynek' },
    actionLabel: 'Szukaj punktów',
  },
  {
    id: 'm-run',
    title: 'Poranny bieg',
    description: 'Przełącz się na tryb Bieg i rusz przez plac.',
    rewardPts: 45,
    target: 1,
    getValue: (p) => (p.usedModes.includes('run') ? 1 : 0),
    jumpTo: { mode: 'run' },
    actionLabel: 'Włącz Bieg',
  },
  {
    id: 'm-drive',
    title: 'Przejażdżka po mieście',
    description: 'Wsiądź do pojazdu w trybie Jazda i objedź okolicę.',
    rewardPts: 70,
    target: 1,
    getValue: (p) => (p.usedModes.includes('drive') ? 1 : 0),
    jumpTo: { mode: 'drive' },
    actionLabel: 'Wsiądź do auta',
  },
  {
    id: 'm-fly',
    title: 'Lot nad miastem',
    description: 'Wzleć w powietrze w trybie Lot i zbierz gwiazdy nad dachami.',
    rewardPts: 95,
    target: 1,
    getValue: (p) => (p.usedModes.includes('fly') ? 1 : 0),
    jumpTo: { mode: 'fly' },
    actionLabel: 'Wzleć teraz',
  },
  {
    id: 'm-chat',
    title: 'Życie towarzyskie',
    description: 'Podejdź do przechodnia lub zleceniodawcy i rozpocznij rozmowę.',
    rewardPts: 85,
    target: 1,
    getValue: (p) => Math.min(1, p.chatsStarted),
    jumpTo: { action: 'chat' },
    actionLabel: 'Otwórz czat',
  },
  {
    id: 'm-world-2',
    title: 'Podróżnik świata',
    description: 'Odwiedź co najmniej 2 różne miasta na globie.',
    rewardPts: 120,
    target: 2,
    getValue: (p) => Math.min(2, p.visitedCities.length),
    jumpTo: { action: 'globe' },
    actionLabel: 'Otwórz Glob 3D',
  },
  {
    id: 'm-world-4',
    title: 'Obywatel świata',
    description: 'Odwiedź wszystkie 4 miasta: Olkusz, Nowy Jork, Berlin i Madryt.',
    rewardPts: 220,
    target: 4,
    getValue: (p) => Math.min(4, p.visitedCities.length),
    jumpTo: { action: 'globe' },
    actionLabel: 'Podróżuj',
  },
  {
    id: 'm-coins-15',
    title: 'Mistrz miasta',
    description: 'Zbierz 15 złotych punktów w trakcie spacerów, jazdy lub lotu.',
    rewardPts: 180,
    target: 15,
    getValue: (p) => Math.min(15, p.coinsCollected),
  },
];

export const INITIAL_PROGRESS: PlayerProgress = {
  points: 120,
  coinsCollected: 0,
  visitedCities: ['olkusz'],
  completedMissionIds: [],
  usedModes: ['walk'],
  chatsStarted: 0,
  listingsAccepted: 0,
  visitedRynek: false,
  energy: 100,
  visitedCapitals: ['PL'],
  currentCapitalCode: 'PL',
  tickets: [],
};

export const PROGRESS_STORAGE_KEY = 'gigmiasto_progress_v1';

export function loadProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return INITIAL_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      points: typeof parsed.points === 'number' ? parsed.points : 120,
      coinsCollected: typeof parsed.coinsCollected === 'number' ? parsed.coinsCollected : 0,
      visitedCities: Array.isArray(parsed.visitedCities) && parsed.visitedCities.length > 0 ? parsed.visitedCities : ['olkusz'],
      completedMissionIds: Array.isArray(parsed.completedMissionIds) ? parsed.completedMissionIds : [],
      usedModes: Array.isArray(parsed.usedModes) && parsed.usedModes.length > 0 ? parsed.usedModes : ['walk'],
      chatsStarted: typeof parsed.chatsStarted === 'number' ? parsed.chatsStarted : 0,
      listingsAccepted: typeof parsed.listingsAccepted === 'number' ? parsed.listingsAccepted : 0,
      visitedRynek: Boolean(parsed.visitedRynek),
      energy: typeof parsed.energy === 'number' ? Math.max(20, Math.min(100, parsed.energy)) : 100,
      visitedCapitals: Array.isArray(parsed.visitedCapitals) && parsed.visitedCapitals.length > 0 ? parsed.visitedCapitals : ['PL'],
      currentCapitalCode: typeof parsed.currentCapitalCode === 'string' && parsed.currentCapitalCode ? parsed.currentCapitalCode : 'PL',
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
    };
  } catch {
    return INITIAL_PROGRESS;
  }
}

export function saveProgress(p: PlayerProgress): void {
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Ignore storage errors in private browsing
  }
}

export function getPlayerLevel(points: number): { level: number; nextLevelPts: number; pct: number } {
  const level = Math.floor(points / 150) + 1;
  const base = (level - 1) * 150;
  const nextLevelPts = level * 150;
  const pct = Math.max(0, Math.min(100, ((points - base) / 150) * 100));
  return { level, nextLevelPts, pct };
}
