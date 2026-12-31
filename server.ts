import 'dotenv/config';
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

type ListingCategory = 'zlecenia' | 'noclegi' | 'komunikacja';
type CityId = 'olkusz' | 'new-york' | 'berlin' | 'madrid';
type CountryName = 'Polska' | 'USA' | 'Niemcy' | 'Hiszpania';
type LanguageCode = 'pl' | 'en' | 'de' | 'es' | 'uk' | 'fr';

interface ListingRecord {
  id: string;
  category: ListingCategory;
  title: string;
  roleTag: string;
  description: string;
  cityId: CityId;
  cityName: string;
  street: string;
  country: CountryName;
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
  verifiedHost?: boolean;
}

interface PersonRecord {
  id: string;
  name: string;
  role: string;
  cityId: CityId;
  cityName: string;
  country: CountryName;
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

interface ChatMessageRecord {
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

interface StoreState {
  listings: ListingRecord[];
  people: PersonRecord[];
  messages: ChatMessageRecord[];
}

const LANGUAGE_NAMES: Record<LanguageCode, string> = {
  pl: 'Polish',
  en: 'English',
  de: 'German',
  es: 'Spanish',
  uk: 'Ukrainian',
  fr: 'French',
};

const SEED_PEOPLE: PersonRecord[] = [
  {
    id: 'p-kamil',
    name: 'MTC_Kamil',
    role: 'Kierowca kat. B / Logistyka',
    cityId: 'olkusz',
    cityName: 'Olkusz',
    country: 'Polska',
    language: 'pl',
    distanceKm: 1.2,
    bio: 'Dyspozycyjny od zaraz na krótkie trasy, dostawy i przeprowadzki w okolicy Olkusza i Krakowa.',
    skills: ['Kierowca B', 'Rozładunek', 'Transport'],
    shirtColor: '#2563eb',
    accentColor: '#06b6d4',
    hairColor: '#1e1b18',
    hasCap: true,
    position: { x: -4.2, z: 3.6 },
    heading: 0.7,
    rateLabel: '240 ZŁ / dzień',
    availability: 'Od zaraz',
    completedGigs: 34,
  },
  {
    id: 'p-elena',
    name: 'Elena',
    role: 'Koordynatorka montażu / Eventy',
    cityId: 'olkusz',
    cityName: 'Olkusz',
    country: 'Polska',
    language: 'en',
    distanceKm: 2.1,
    bio: 'Looking for short-term event crew and weekend setup helpers near Olkusz Rynek. Instant payout after shift.',
    skills: ['Eventy', 'Montaż', 'Obsługa gości'],
    shirtColor: '#0d9488',
    accentColor: '#f59e0b',
    hairColor: '#5b3a29',
    position: { x: 4.5, z: 2.4 },
    heading: -0.9,
    rateLabel: '180 ZŁ / zmiana',
    availability: 'Dziś wieczorem',
    completedGigs: 19,
  },
  {
    id: 'p-marek',
    name: 'Marek_Bud',
    role: 'Remonty i pomoc budowlana',
    cityId: 'olkusz',
    cityName: 'Olkusz',
    country: 'Polska',
    language: 'pl',
    distanceKm: 3.8,
    bio: 'Krótkie zlecenia wykończeniowe, malowanie, skręcanie mebli i pomoc na budowie bez pośredników.',
    skills: ['Budownictwo', 'Malowanie', 'Montaż mebli'],
    shirtColor: '#d97706',
    accentColor: '#fde68a',
    hairColor: '#3f3026',
    position: { x: -2.0, z: -5.4 },
    heading: 0.2,
    rateLabel: '280 ZŁ / dzień',
    availability: 'Jutro rano',
    completedGigs: 52,
  },
  {
    id: 'p-ania-rynek',
    name: 'Ania_Rynek',
    role: 'Obsługa kawiarni / Barista',
    cityId: 'olkusz',
    cityName: 'Olkusz',
    country: 'Polska',
    language: 'pl',
    distanceKm: 0.2,
    bio: 'Pracuję w ogródku na Rynku w Olkuszu. Szukam pomocy na weekendowe popołudnia i wieczorne koncerty przy fontannie.',
    skills: ['Barista', 'Obsługa gości', 'Eventy'],
    shirtColor: '#e11d48',
    accentColor: '#fbbf24',
    hairColor: '#451a03',
    position: { x: -7.4, z: -22.2 },
    heading: 0.9,
    rateLabel: '38 ZŁ / godz.',
    availability: 'Dzisiaj na Rynku',
    completedGigs: 27,
  },
  {
    id: 'p-tomasz-rynek',
    name: 'Tomasz_Guide',
    role: 'Przewodnik i foto na Rynku',
    cityId: 'olkusz',
    cityName: 'Olkusz',
    country: 'Polska',
    language: 'en',
    distanceKm: 0.3,
    bio: 'Walking around the town square fountain — I help visitors find short-term rooms, rides, and quick photo gigs.',
    skills: ['Fotografia', 'Przewodnik', 'Tłumaczenia'],
    shirtColor: '#0284c7',
    accentColor: '#34d399',
    hairColor: '#1f2937',
    hasGlasses: true,
    position: { x: 6.2, z: -25.4 },
    heading: -1.1,
    rateLabel: '160 ZŁ / spacer',
    availability: 'Przy fontannie',
    completedGigs: 41,
  },
  {
    id: 'p-mike',
    name: 'Mike_NYC',
    role: 'Times Square Dispatch & Rides',
    cityId: 'new-york',
    cityName: 'Nowy Jork',
    country: 'USA',
    language: 'en',
    distanceKm: 0.8,
    bio: 'Connecting temporary stagehands, delivery couriers, and short-term shared rooms in Midtown Manhattan.',
    skills: ['Courier', 'Stagehand', 'Van Rides'],
    shirtColor: '#ef4444',
    accentColor: '#fbbf24',
    hairColor: '#1f2937',
    hasGlasses: true,
    position: { x: -3.8, z: 4.0 },
    heading: 0.6,
    rateLabel: '180 USD / shift',
    availability: 'Today',
    completedGigs: 61,
  },
  {
    id: 'p-sofia',
    name: 'Sofia_NY',
    role: 'Pop-up Retail & Hospitality',
    cityId: 'new-york',
    cityName: 'Nowy Jork',
    country: 'USA',
    language: 'es',
    distanceKm: 1.9,
    bio: 'Busco ayudantes para montaje de tienda temporal en Times Square. Pago el mismo día al terminar.',
    skills: ['Retail', 'Bilingual', 'Event Setup'],
    shirtColor: '#10b981',
    accentColor: '#ffffff',
    hairColor: '#171717',
    hasCap: true,
    position: { x: 4.1, z: -2.2 },
    heading: -1.4,
    rateLabel: '165 USD / shift',
    availability: 'Now',
    completedGigs: 28,
  },
  {
    id: 'p-lukas',
    name: 'Lukas_BLN',
    role: 'Kurier & Lagerhilfe',
    cityId: 'berlin',
    cityName: 'Berlin',
    country: 'Niemcy',
    language: 'de',
    distanceKm: 2.5,
    bio: 'Suche kurzfristige Unterstützung für Umzug und Lager am Alexanderplatz. Sofortzahlung per Überweisung.',
    skills: ['Umzug', 'Lager', 'Lieferung'],
    shirtColor: '#4f46e5',
    accentColor: '#38bdf8',
    hairColor: '#4b3621',
    hasGlasses: true,
    position: { x: -3.1, z: 1.8 },
    heading: 0.4,
    rateLabel: '140 EUR / Tag',
    availability: 'Sofort',
    completedGigs: 41,
  },
  {
    id: 'p-carlos',
    name: 'Carlos_MAD',
    role: 'Logística & Eventos Gran Vía',
    cityId: 'madrid',
    cityName: 'Madryt',
    country: 'Hiszpania',
    language: 'es',
    distanceKm: 1.6,
    bio: 'Necesitamos personal temporal para montaje de terrazas y transporte rápido en el centro de Madrid.',
    skills: ['Eventos', 'Logística', 'Hostelería'],
    shirtColor: '#ea580c',
    accentColor: '#fef08a',
    hairColor: '#1c1917',
    position: { x: 3.6, z: 2.5 },
    heading: -0.6,
    rateLabel: '125 EUR / jornada',
    availability: 'Hoy',
    completedGigs: 23,
  },
];

const SEED_LISTINGS: ListingRecord[] = [
  {
    id: 'l-olk-1',
    category: 'zlecenia',
    title: 'Kierowca / Budownictwo — pilny kurs',
    roleTag: 'Praca · Kierowca / Budownictwo',
    description:
      'Jednorazowy przewóz materiałów wykończeniowych busem na terenie Olkusza i okolic (do 10 km). Pomoc przy załadunku mile widziana, wypłata od ręki po rozładunku.',
    cityId: 'olkusz',
    cityName: 'Olkusz',
    street: 'Rynek 14',
    country: 'Polska',
    distanceKm: 1.4,
    price: 240,
    currency: 'ZŁ',
    durationLabel: 'Jednorazowe · 4 godz.',
    createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    authorId: 'p-kamil',
    authorName: 'MTC_Kamil',
    authorLang: 'pl',
    position: { x: -5.4, z: -2.0 },
    applicantsCount: 3,
    verifiedHost: true,
  },
  {
    id: 'l-olk-2',
    category: 'zlecenia',
    title: 'Pomoc przy montażu sceny i namiotów',
    roleTag: 'Praca · Event / Montaż',
    description:
      'Potrzebne 2 osoby do rozłożenia stanowisk na wydarzeniu plenerowym przy ul. Floriańskiej. Zapewniamy wodę, ciepły posiłek i rozliczenie zaraz po zakończeniu.',
    cityId: 'olkusz',
    cityName: 'Olkusz',
    street: 'ul. Floriańska 8',
    country: 'Polska',
    distanceKm: 2.6,
    price: 210,
    currency: 'ZŁ',
    durationLabel: 'Dziś · 5 godz.',
    createdAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
    authorId: 'p-elena',
    authorName: 'Elena',
    authorLang: 'en',
    position: { x: 5.8, z: -3.2 },
    applicantsCount: 5,
    verifiedHost: true,
  },
  {
    id: 'l-olk-3',
    category: 'noclegi',
    title: 'Pokój gościnny przy Rynku (1–3 noce)',
    roleTag: 'Nocleg · Biurowa NTC',
    description:
      'Cichy, umeblowany pokój dla osób przyjeżdżających na krótkie zlecenia w Olkuszu. Szybkie Wi-Fi, łazienka i aneks kuchenny, bez kaucji.',
    cityId: 'olkusz',
    cityName: 'Olkusz',
    street: 'ul. Kazimierza Wielkiego 5',
    country: 'Polska',
    distanceKm: 0.9,
    price: 95,
    currency: 'ZŁ',
    durationLabel: 'Za dobę · dostępne dziś',
    createdAt: new Date(Date.now() - 1000 * 60 * 75).toISOString(),
    authorId: 'p-marek',
    authorName: 'Marek_Bud',
    authorLang: 'pl',
    position: { x: -4.2, z: -8.0 },
    applicantsCount: 2,
    verifiedHost: true,
  },
  {
    id: 'l-olk-4',
    category: 'komunikacja',
    title: 'Wspólny bus: Olkusz ↔ Kraków Centrum',
    roleTag: 'Transport · Bus 10km+',
    description:
      'Wyjazd codziennie o 06:30 spod przystanku Rynek, powrót o 16:00. Wolne 3 miejsca dla osób jadących na zlecenia tymczasowe.',
    cityId: 'olkusz',
    cityName: 'Olkusz',
    street: 'ul. Krakowska 2',
    country: 'Polska',
    distanceKm: 3.1,
    price: 25,
    currency: 'ZŁ',
    durationLabel: 'Przejazd w 1 stronę',
    createdAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    authorId: 'p-kamil',
    authorName: 'MTC_Kamil',
    authorLang: 'pl',
    position: { x: 4.0, z: 6.2 },
    applicantsCount: 4,
  },
  {
    id: 'l-olk-5',
    category: 'zlecenia',
    title: 'Bielenie i malowanie lokalu usługowego',
    roleTag: 'Praca · Remont',
    description:
      'Jednodniowe zlecenie — odświeżenie dwóch pomieszczeń białą farbą. Narzędzia i farby czekają na miejscu.',
    cityId: 'olkusz',
    cityName: 'Olkusz',
    street: 'ul. Szpitalna 11',
    country: 'Polska',
    distanceKm: 6.4,
    price: 320,
    currency: 'ZŁ',
    durationLabel: 'Jednorazowe · 7 godz.',
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    authorId: 'p-marek',
    authorName: 'Marek_Bud',
    authorLang: 'pl',
    position: { x: 6.4, z: 1.5 },
    applicantsCount: 2,
  },
  {
    id: 'l-nyc-1',
    category: 'zlecenia',
    title: 'Evening Stagehand & Sound Check Crew',
    roleTag: 'Praca · Event / Times Square',
    description:
      'Immediate 5-hour shift helping unload audio racks and stage panels near 45th Street. Paid directly right after wrap.',
    cityId: 'new-york',
    cityName: 'Nowy Jork',
    street: 'W 45th St & Broadway',
    country: 'USA',
    distanceKm: 0.7,
    price: 185,
    currency: 'USD',
    durationLabel: 'Tonight · 5 hrs',
    createdAt: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
    authorId: 'p-mike',
    authorName: 'Mike_NYC',
    authorLang: 'en',
    position: { x: -5.2, z: -2.5 },
    applicantsCount: 6,
    verifiedHost: true,
  },
  {
    id: 'l-nyc-2',
    category: 'zlecenia',
    title: 'Pop-up Store Merchandising Helper',
    roleTag: 'Praca · Retail / Pop-up',
    description:
      'Ayuda con organización de cajas y montaje de escaparates en Broadway. No se requiere contrato largo, pago el mismo día.',
    cityId: 'new-york',
    cityName: 'Nowy Jork',
    street: '1500 Broadway',
    country: 'USA',
    distanceKm: 1.5,
    price: 160,
    currency: 'USD',
    durationLabel: 'One-day · 6 hrs',
    createdAt: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
    authorId: 'p-sofia',
    authorName: 'Sofia_NY',
    authorLang: 'es',
    position: { x: 5.5, z: -4.1 },
    applicantsCount: 4,
    verifiedHost: true,
  },
  {
    id: 'l-nyc-3',
    category: 'noclegi',
    title: 'Private Worker Room near Hell’s Kitchen',
    roleTag: 'Nocleg · Midtown West',
    description:
      'Clean single room 6 minutes from Times Square. Flexible nightly booking for visiting gig workers.',
    cityId: 'new-york',
    cityName: 'Nowy Jork',
    street: '9th Ave & 46th St',
    country: 'USA',
    distanceKm: 2.3,
    price: 89,
    currency: 'USD',
    durationLabel: 'Per night',
    createdAt: new Date(Date.now() - 1000 * 60 * 80).toISOString(),
    authorId: 'p-mike',
    authorName: 'Mike_NYC',
    authorLang: 'en',
    position: { x: -4.6, z: -8.6 },
    applicantsCount: 3,
  },
  {
    id: 'l-nyc-4',
    category: 'komunikacja',
    title: 'Shared Van: Midtown ↔ JFK Airport',
    roleTag: 'Transport · Shuttle',
    description:
      'Direct morning ride from Times Square corner with space for tool bags and luggage.',
    cityId: 'new-york',
    cityName: 'Nowy Jork',
    street: '42nd St Plaza',
    country: 'USA',
    distanceKm: 4.8,
    price: 28,
    currency: 'USD',
    durationLabel: 'One-way ride',
    createdAt: new Date(Date.now() - 1000 * 60 * 110).toISOString(),
    authorId: 'p-sofia',
    authorName: 'Sofia_NY',
    authorLang: 'es',
    position: { x: 4.4, z: 5.6 },
    applicantsCount: 5,
  },
  {
    id: 'l-bln-1',
    category: 'zlecenia',
    title: 'Umzugshelfer für 4 Stunden (Mitte)',
    roleTag: 'Praca · Transport / Umzug',
    description:
      'Zwei kräftige Helfer für Kartons und Sofa am Alexanderplatz. Direkte Auszahlung nach Feierabend.',
    cityId: 'berlin',
    cityName: 'Berlin',
    street: 'Alexanderplatz 7',
    country: 'Niemcy',
    distanceKm: 1.8,
    price: 120,
    currency: 'EUR',
    durationLabel: 'Heute · 4 Std.',
    createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    authorId: 'p-lukas',
    authorName: 'Lukas_BLN',
    authorLang: 'de',
    position: { x: -4.8, z: -1.8 },
    applicantsCount: 4,
    verifiedHost: true,
  },
  {
    id: 'l-bln-2',
    category: 'noclegi',
    title: 'Kurzzeit-Zimmer für Monteure',
    roleTag: 'Nocleg · Mitte',
    description:
      'Helles Zimmer mit schnellem Internet, ideal für kurze Einsätze in Berlin.',
    cityId: 'berlin',
    cityName: 'Berlin',
    street: 'Karl-Liebknecht-Str. 12',
    country: 'Niemcy',
    distanceKm: 2.9,
    price: 68,
    currency: 'EUR',
    durationLabel: 'Pro Nacht',
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    authorId: 'p-lukas',
    authorName: 'Lukas_BLN',
    authorLang: 'de',
    position: { x: 5.1, z: -4.6 },
    applicantsCount: 1,
  },
  {
    id: 'l-mad-1',
    category: 'zlecenia',
    title: 'Ayudante montaje terraza nocturna',
    roleTag: 'Praca · Eventos / Hostelería',
    description:
      'Montaje rápido de mesas y luces en Gran Vía antes de la apertura de tarde. Pago inmediato al terminar.',
    cityId: 'madrid',
    cityName: 'Madryt',
    street: 'Gran Vía 28',
    country: 'Hiszpania',
    distanceKm: 1.1,
    price: 110,
    currency: 'EUR',
    durationLabel: 'Hoy · 4 h',
    createdAt: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
    authorId: 'p-carlos',
    authorName: 'Carlos_MAD',
    authorLang: 'es',
    position: { x: 5.0, z: -2.4 },
    applicantsCount: 3,
    verifiedHost: true,
  },
];

const SEED_MESSAGES: ChatMessageRecord[] = [
  {
    id: 'm-1',
    roomId: 'p-elena',
    senderId: 'p-elena',
    senderName: 'Elena',
    text: 'Hi! Are you available around 17:00 today near Olkusz Rynek for the stage setup?',
    sourceLang: 'en',
    translatedText: 'Cześć! Czy jesteś dostępny dziś około 17:00 przy Rynku w Olkuszu do montażu sceny?',
    targetLang: 'pl',
    timestamp: new Date(Date.now() - 1000 * 60 * 24).toISOString(),
  },
  {
    id: 'm-2',
    roomId: 'p-elena',
    senderId: 'me',
    senderName: 'Ty',
    text: 'Tak, będę na miejscu 10 minut wcześniej. Czy mam zabrać rękawice robocze?',
    sourceLang: 'pl',
    translatedText: 'Yes, I will be there 10 minutes early. Should I bring work gloves?',
    targetLang: 'en',
    timestamp: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
  },
  {
    id: 'm-3',
    roomId: 'p-mike',
    senderId: 'p-mike',
    senderName: 'Mike_NYC',
    text: 'Hello! The Times Square crew meets at 45th & Broadway. Instant cash or transfer after the shift.',
    sourceLang: 'en',
    translatedText: 'Cześć! Ekipa na Times Square spotyka się przy 45th i Broadway. Wypłata od razu po zmianie.',
    targetLang: 'pl',
    timestamp: new Date(Date.now() - 1000 * 60 * 32).toISOString(),
  },
  {
    id: 'm-4',
    roomId: 'p-lukas',
    senderId: 'p-lukas',
    senderName: 'Lukas_BLN',
    text: 'Hallo! Brauchst du eine Mitfahrgelegenheit oder bist du direkt am Alexanderplatz?',
    sourceLang: 'de',
    translatedText: 'Cześć! Potrzebujesz podwózki, czy będziesz bezpośrednio przy Alexanderplatz?',
    targetLang: 'pl',
    timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
  },
];

function loadStore(): StoreState {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreState>;
      if (Array.isArray(parsed.listings) && Array.isArray(parsed.people) && Array.isArray(parsed.messages)) {
        const existingPeopleIds = new Set(parsed.people.map((p) => p.id));
        const missingPeople = SEED_PEOPLE.filter((p) => !existingPeopleIds.has(p.id));
        return {
          listings: parsed.listings,
          people: missingPeople.length > 0 ? [...parsed.people, ...missingPeople] : parsed.people,
          messages: parsed.messages,
        };
      }
    }
  } catch (err) {
    console.warn('Could not read store.json, starting with seed data:', err);
  }
  return {
    listings: [...SEED_LISTINGS],
    people: [...SEED_PEOPLE],
    messages: [...SEED_MESSAGES],
  };
}

function saveStore(state: StoreState): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not persist store.json:', err);
  }
}

const store = loadStore();

// Initialize shared Gemini client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const clients = new Map<WebSocket, { id: string; name: string; cityId: CityId; x: number; z: number; heading: number; shirtColor: string; language: LanguageCode }>();

  function broadcast(payload: unknown, exclude?: WebSocket) {
    const data = JSON.stringify(payload);
    for (const [ws] of clients) {
      if (ws !== exclude && ws.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    }
  }

  wss.on('connection', (ws) => {
    const clientId = `u-${Math.random().toString(36).slice(2, 9)}`;
    const defaultUser = {
      id: clientId,
      name: 'Gość',
      cityId: 'olkusz' as CityId,
      x: 0,
      z: 3.5,
      heading: 0,
      shirtColor: '#06b6d4',
      language: 'pl' as LanguageCode,
    };
    clients.set(ws, defaultUser);

    ws.send(
      JSON.stringify({
        type: 'init',
        clientId,
        presence: Array.from(clients.values()),
      }),
    );

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg.type === 'user:join') {
          const current = clients.get(ws);
          if (current) {
            current.name = String(msg.name || 'Gość').slice(0, 32);
            current.cityId = msg.cityId || current.cityId;
            current.language = msg.language || current.language;
            current.shirtColor = String(msg.shirtColor || '#06b6d4');
            broadcast({ type: 'presence:update', user: current }, ws);
          }
        } else if (msg.type === 'user:move') {
          const current = clients.get(ws);
          if (current) {
            current.x = Number(msg.x) || 0;
            current.z = Number(msg.z) || 0;
            current.heading = Number(msg.heading) || 0;
            current.cityId = msg.cityId || current.cityId;
            broadcast({ type: 'presence:update', user: current }, ws);
          }
        } else if (msg.type === 'chat:send') {
          const item: ChatMessageRecord = {
            id: typeof msg.id === 'string' ? msg.id : `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            roomId: String(msg.roomId || 'general').slice(0, 64),
            senderId: String(msg.senderId || clientId).slice(0, 64),
            senderName: String(msg.senderName || 'Ty').slice(0, 48),
            text: String(msg.text || '').slice(0, 1200),
            sourceLang: (msg.sourceLang || 'pl') as LanguageCode,
            translatedText: typeof msg.translatedText === 'string' ? msg.translatedText.slice(0, 1500) : undefined,
            targetLang: msg.targetLang as LanguageCode | undefined,
            timestamp: new Date().toISOString(),
            isVoice: Boolean(msg.isVoice),
          };
          if (item.text.trim()) {
            const exists = store.messages.some((m) => m.id === item.id);
            if (!exists) {
              store.messages.push(item);
              if (store.messages.length > 500) {
                store.messages = store.messages.slice(-500);
              }
              saveStore(store);
              broadcast({ type: 'chat:message', message: item });
            }
          }
        }
      } catch (err) {
        console.warn('Invalid WS message:', err);
      }
    });

    ws.on('close', () => {
      const user = clients.get(ws);
      clients.delete(ws);
      if (user) {
        broadcast({ type: 'presence:leave', id: user.id });
      }
    });
  });

  // REST API routes
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, listingsCount: store.listings.length, onlineCount: clients.size });
  });

  app.get('/api/listings', (req, res) => {
    const category = String(req.query.category || '');
    const cityId = String(req.query.cityId || '');
    const country = String(req.query.country || '');
    const q = String(req.query.q || '').trim().toLowerCase();
    const maxDistance = req.query.maxDistance ? Number(req.query.maxDistance) : undefined;

    const filtered = store.listings.filter((item) => {
      if (category && category !== 'all' && item.category !== category) return false;
      if (cityId && cityId !== 'all' && item.cityId !== cityId) return false;
      if (country && country !== 'all' && item.country !== country) return false;
      if (Number.isFinite(maxDistance) && maxDistance !== undefined && item.distanceKm > maxDistance) return false;
      if (q) {
        const hay = `${item.title} ${item.roleTag} ${item.cityName} ${item.street} ${item.country} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    res.json({ listings: filtered });
  });

  app.post('/api/listings', (req, res) => {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const category = (['zlecenia', 'noclegi', 'komunikacja'].includes(body.category)
      ? body.category
      : 'zlecenia') as ListingCategory;
    const cityId = (['olkusz', 'new-york', 'berlin', 'madrid'].includes(body.cityId)
      ? body.cityId
      : 'olkusz') as CityId;

    if (!title || title.length < 3) {
      res.status(400).json({ error: 'Podaj tytuł ogłoszenia (min. 3 znaki).' });
      return;
    }

    const cityMeta: Record<CityId, { name: string; country: CountryName; currency: 'ZŁ' | 'USD' | 'EUR' }> = {
      olkusz: { name: 'Olkusz', country: 'Polska', currency: 'ZŁ' },
      'new-york': { name: 'Nowy Jork', country: 'USA', currency: 'USD' },
      berlin: { name: 'Berlin', country: 'Niemcy', currency: 'EUR' },
      madrid: { name: 'Madryt', country: 'Hiszpania', currency: 'EUR' },
    };
    const meta = cityMeta[cityId];

    // Place the new pin nicely along the street corridor
    const randX = Number(((Math.random() > 0.5 ? 1 : -1) * (3.2 + Math.random() * 4.2)).toFixed(2));
    const randZ = Number((-7 + Math.random() * 14).toFixed(2));

    const newListing: ListingRecord = {
      id: `l-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category,
      title: title.slice(0, 90),
      roleTag:
        category === 'zlecenia'
          ? `Praca · ${String(body.roleTag || 'Zlecenie tymczasowe').slice(0, 36)}`
          : category === 'noclegi'
            ? `Nocleg · ${String(body.roleTag || 'Krótki pobyt').slice(0, 36)}`
            : `Transport · ${String(body.roleTag || 'Przejazd').slice(0, 36)}`,
      description: (description || 'Krótkie ogłoszenie dodane bezpośrednio na mapie 3D.').slice(0, 600),
      cityId,
      cityName: meta.name,
      street: String(body.street || (cityId === 'new-york' ? 'Broadway' : 'Rynek')).slice(0, 60),
      country: meta.country,
      distanceKm: Number((0.6 + Math.random() * 5.2).toFixed(1)),
      price: Math.max(1, Math.min(99999, Number(body.price) || 150)),
      currency: body.currency === 'USD' || body.currency === 'EUR' || body.currency === 'ZŁ' ? body.currency : meta.currency,
      durationLabel: String(body.durationLabel || 'Jednorazowe · od zaraz').slice(0, 48),
      createdAt: new Date().toISOString(),
      authorId: 'me',
      authorName: String(body.authorName || 'Ty').slice(0, 32),
      authorLang: (['pl', 'en', 'de', 'es', 'uk', 'fr'].includes(body.authorLang) ? body.authorLang : 'pl') as LanguageCode,
      position: { x: randX, z: randZ },
      applicantsCount: 0,
      verifiedHost: true,
    };

    store.listings.unshift(newListing);
    saveStore(store);
    broadcast({ type: 'listing:created', listing: newListing });
    res.status(201).json({ listing: newListing });
  });

  app.post('/api/listings/:id/accept', (req, res) => {
    const id = req.params.id;
    const target = store.listings.find((l) => l.id === id);
    if (!target) {
      res.status(404).json({ error: 'Nie znaleziono ogłoszenia.' });
      return;
    }
    target.applicantsCount += 1;
    saveStore(store);
    broadcast({ type: 'listing:updated', listing: target });
    res.json({ listing: target });
  });

  app.get('/api/people', (req, res) => {
    const cityId = String(req.query.cityId || '');
    const list = cityId && cityId !== 'all' ? store.people.filter((p) => p.cityId === cityId) : store.people;
    res.json({ people: list });
  });

  app.get('/api/messages/:roomId', (req, res) => {
    const roomId = req.params.roomId;
    const messages = store.messages.filter((m) => m.roomId === roomId).slice(-120);
    res.json({ messages });
  });

  // Real Gemini live translation endpoint via Interactions API
  app.post('/api/translate', async (req, res) => {
    const text = String(req.body?.text || '').trim();
    const targetLangRaw = String(req.body?.targetLang || 'pl');
    const sourceLangRaw = req.body?.sourceLang ? String(req.body.sourceLang) : 'auto';

    if (!text) {
      res.status(400).json({ error: 'Brak tekstu do przetłumaczenia.' });
      return;
    }
    if (text.length > 1200) {
      res.status(400).json({ error: 'Tekst jest za długi (maks. 1200 znaków).' });
      return;
    }

    const targetLang = (targetLangRaw in LANGUAGE_NAMES ? targetLangRaw : 'pl') as LanguageCode;
    const targetName = LANGUAGE_NAMES[targetLang];
    const sourceHint =
      sourceLangRaw !== 'auto' && sourceLangRaw in LANGUAGE_NAMES
        ? LANGUAGE_NAMES[sourceLangRaw as LanguageCode]
        : 'auto-detect';

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Klucz GEMINI_API_KEY nie jest jeszcze skonfigurowany w panelu Secrets.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are a fast real-time live chat translator for a local gig marketplace. Translate naturally and concisely, preserving tone, amounts, times, and names. Return only JSON matching the schema.',
        input: `Source language: ${sourceHint}\nTarget language: ${targetName}\nText: ${text}`,
        store: false,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              translatedText: { type: 'string', description: 'The translated message text.' },
              detectedLanguage: {
                type: 'string',
                description: 'Two-letter ISO language code of the original text (e.g. pl, en, de, es, uk, fr).',
              },
            },
            required: ['translatedText', 'detectedLanguage'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw) as { translatedText?: string; detectedLanguage?: string };
      res.json({
        translatedText: parsed.translatedText || text,
        detectedLanguage: (parsed.detectedLanguage || sourceLangRaw || 'en').toLowerCase().slice(0, 2),
        targetLang,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Błąd połączenia z usługą tłumaczenia.';
      console.error('Translation API error:', message);
      res.status(502).json({ error: message });
    }
  });

  // Vite dev middleware or static dist serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`GigMiasto server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
