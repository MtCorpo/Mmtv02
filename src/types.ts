export type ListingCategory = 'zlecenia' | 'noclegi' | 'komunikacja';

export type CityId = 'olkusz' | 'new-york' | 'berlin' | 'madrid';

export type CountryFilter = 'all' | 'Polska' | 'USA' | 'Niemcy' | 'Hiszpania';

export type LanguageCode = 'pl' | 'en' | 'de' | 'es' | 'uk' | 'fr';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeName: string;
  short: string;
  speechLang: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'pl', label: 'Polski', nativeName: 'Polski', short: 'PL', speechLang: 'pl-PL' },
  { code: 'en', label: 'Angielski', nativeName: 'English', short: 'EN', speechLang: 'en-US' },
  { code: 'de', label: 'Niemiecki', nativeName: 'Deutsch', short: 'DE', speechLang: 'de-DE' },
  { code: 'es', label: 'Hiszpański', nativeName: 'Español', short: 'ES', speechLang: 'es-ES' },
  { code: 'uk', label: 'Ukraiński', nativeName: 'Українська', short: 'UK', speechLang: 'uk-UA' },
  { code: 'fr', label: 'Francuski', nativeName: 'Français', short: 'FR', speechLang: 'fr-FR' },
];

export interface CityConfig {
  id: CityId;
  name: string;
  district: string;
  country: Exclude<CountryFilter, 'all'>;
  currency: 'ZŁ' | 'USD' | 'EUR';
  defaultRadiusKm: number;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  theme: 'european' | 'metropolis';
}

export const CITIES: CityConfig[] = [
  {
    id: 'olkusz',
    name: 'Olkusz',
    district: 'Rynek',
    country: 'Polska',
    currency: 'ZŁ',
    defaultRadiusKm: 10,
    skyTop: '#0b1426',
    skyBottom: '#1c2b45',
    fogColor: '#121d33',
    theme: 'european',
  },
  {
    id: 'new-york',
    name: 'Nowy Jork',
    district: 'Times Square',
    country: 'USA',
    currency: 'USD',
    defaultRadiusKm: 15,
    skyTop: '#0a1228',
    skyBottom: '#1f2848',
    fogColor: '#101830',
    theme: 'metropolis',
  },
  {
    id: 'berlin',
    name: 'Berlin',
    district: 'Alexanderplatz',
    country: 'Niemcy',
    currency: 'EUR',
    defaultRadiusKm: 12,
    skyTop: '#0d1829',
    skyBottom: '#233147',
    fogColor: '#152236',
    theme: 'european',
  },
  {
    id: 'madrid',
    name: 'Madryt',
    district: 'Gran Vía',
    country: 'Hiszpania',
    currency: 'EUR',
    defaultRadiusKm: 12,
    skyTop: '#16132b',
    skyBottom: '#33284a',
    fogColor: '#1f1b38',
    theme: 'european',
  },
];

export interface Listing {
  id: string;
  category: ListingCategory;
  title: string;
  roleTag: string;
  description: string;
  cityId: CityId;
  cityName: string;
  street: string;
  country: Exclude<CountryFilter, 'all'>;
  distanceKm: number;
  price: number;
  currency: 'ZŁ' | 'USD' | 'EUR';
  durationLabel: string;
  createdAt: string;
  authorId: string;
  authorName: string;
  authorLang: LanguageCode;
  position: { x: number; z: number };
  applicantsCount: number;
  acceptedByMe?: boolean;
  verifiedHost?: boolean;
}

export interface PersonProfile {
  id: string;
  name: string;
  role: string;
  cityId: CityId;
  cityName: string;
  country: Exclude<CountryFilter, 'all'>;
  language: LanguageCode;
  distanceKm: number;
  bio: string;
  skills: string[];
  shirtColor: string;
  accentColor: string;
  hairColor: string;
  hasGlasses?: boolean;
  hasCap?: boolean;
  position: { x: number; z: number };
  heading: number;
  rateLabel: string;
  availability: string;
  completedGigs: number;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  text: string;
  sourceLang: LanguageCode;
  translatedText?: string;
  targetLang?: LanguageCode;
  timestamp: string;
  isVoice?: boolean;
}

export interface LivePresenceUser {
  id: string;
  name: string;
  cityId: CityId;
  x: number;
  z: number;
  heading: number;
  shirtColor: string;
  language: LanguageCode;
}

export type ActiveTab = 'zlecenia' | 'noclegi' | 'komunikacja' | 'odkrywaj' | 'czaty';

export type AtmosphereMode = 'auto' | 'day' | 'dusk' | 'night';

export type GameEngineStyle = 'gtav' | 'witcher' | 'farcry' | 'standard';

export type CameraViewMode = 'orbit' | 'tpp' | 'fpp' | 'topdown';

export type CityZone = 'street' | 'rynek';

export type TravelMode = 'walk' | 'run' | 'drive' | 'fly';

export type TransitTicketType = 'transit' | 'rail' | 'flight' | 'portal';

export interface DigitalTicket {
  id: string;
  fromCode: string;
  fromName: string;
  toCode: string;
  toName: string;
  toCountry: string;
  type: TransitTicketType;
  costPts: number;
  distanceKm: number;
  durationLabel: string;
  purchasedAt: string;
  lat: number;
  lng: number;
}

export interface AtmosphereSnapshot {
  phaseKey: 'day' | 'dusk' | 'night';
  label: string;
  timeLabel: string;
}

export interface PlayerProgress {
  points: number;
  coinsCollected: number;
  visitedCities: CityId[];
  completedMissionIds: string[];
  usedModes: TravelMode[];
  chatsStarted: number;
  listingsAccepted: number;
  visitedRynek: boolean;
  energy: number;
  visitedCapitals: string[];
  currentCapitalCode: string;
  tickets: DigitalTicket[];
}


