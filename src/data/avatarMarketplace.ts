// Marketplace awatara MTC: ubrania, przybory i fanty/gadżety.
// Ceny demo (do decyzji Mikro) — bez prawdziwej płatności.
// Grafiki: darmowy generator Pollinations (bez klucza) + fallback w komponencie.

import { DILLO_GRAPHICS, type DilloGraphicKey } from './dilloGraphics';

export type AvatarCategory = 'ubrania' | 'przybory' | 'fanty' | 'pojazdy';

export interface AvatarItem {
  id: string;
  name: string;
  category: AvatarCategory;
  pricePln: number;
  emoji: string;
  accent: string; // klasy gradientu fallbacku
  prompt: string;
  seed: number;
  tag?: string;
  graphic?: DilloGraphicKey; // grafika Mikro zamiast generatora
  capColor?: string; // kolor czapki (małe logo przód/tył w kolorze czapki)
  spec?: string;
}

export const AVATAR_CATEGORIES: { id: AvatarCategory; label: string; hint: string }[] = [
  { id: 'ubrania', label: 'Ubrania', hint: 'Stroje i zestawy dla awatara' },
  { id: 'przybory', label: 'Przybory', hint: 'Plecaki, narzędzia, akcesoria' },
  { id: 'fanty', label: 'Fanty', hint: 'Gadżety i dodatki specjalne' },
  { id: 'pojazdy', label: 'Pojazdy', hint: 'Rowerki, hulajnogi i więcej' },
];

const style =
  'digital product render, single item centered on dark navy background, cyan rim light, premium game item icon, no text, no people';

export const AVATAR_ITEMS: AvatarItem[] = [
  // Ubrania
  // Koszulki od 250 zł w górę, premium 350 zł; grafika na plecach bez zmian,
  // z przodu haftowany napis, logo na lewym rękawie, jednakowe metki.
  { id: 'tee-lifestyle', name: 'Koszulka Lifestyle Dillo', category: 'ubrania', pricePln: 250, emoji: '👕', accent: 'from-slate-500/40 to-slate-900', seed: 121, tag: 'Dillo', graphic: 'logoLifestyle', spec: 'Grafika plecy · haftowany napis przód · logo lewy rękaw · jednakowe metki', prompt: `t-shirt ${style}` },
  { id: 'tee-gold-head', name: 'Koszulka Gold Head Dillo', category: 'ubrania', pricePln: 280, emoji: '👕', accent: 'from-amber-500/40 to-slate-900', seed: 122, tag: 'Dillo', graphic: 'logoGoldHead', spec: 'Złota głowa krokodyla plecy · haftowany napis przód · logo lewy rękaw · jednakowe metki', prompt: `t-shirt ${style}` },
  { id: 'tee-neon', name: 'Koszulka Neon Dillo', category: 'ubrania', pricePln: 300, emoji: '👕', accent: 'from-sky-500/40 to-slate-900', seed: 123, tag: 'Dillo', graphic: 'logoNeon', spec: 'Neonowe logo plecy · haftowany napis przód · logo lewy rękaw · jednakowe metki', prompt: `t-shirt ${style}` },
  { id: 'tee-graffiti', name: 'Koszulka Graffiti Dillo', category: 'ubrania', pricePln: 320, emoji: '👕', accent: 'from-yellow-500/40 to-slate-900', seed: 124, tag: 'Dillo', graphic: 'logoGraffiti', spec: 'Krokodyl graffiti plecy · haftowany napis przód · logo lewy rękaw · jednakowe metki', prompt: `t-shirt ${style}` },
  { id: 'tee-chapter', name: 'Koszulka Chapter Dillo premium', category: 'ubrania', pricePln: 350, emoji: '👕', accent: 'from-cyan-500/40 to-slate-900', seed: 101, tag: 'Premium', graphic: 'logoCrownBanner', spec: 'Premium haft · grafika plecy bez zmian · haftowany napis przód · logo lewy rękaw · jednakowe metki', prompt: `black premium t-shirt with embroidered crocodile crown logo on chest, streetwear, ${style}` },
  { id: 'tee-chrome', name: 'Koszulka Chrome Dillo premium', category: 'ubrania', pricePln: 350, emoji: '👕', accent: 'from-slate-300/40 to-slate-900', seed: 125, tag: 'Premium', graphic: 'logoChrome', spec: 'Premium · chromowany krokodyl plecy · haftowany napis przód · logo lewy rękaw · jednakowe metki', prompt: `t-shirt ${style}` },
  // Czapki zwykłe bejsbolówki 170–250 zł: różne loga, różny krokodyl i napis Dillo,
  // małe logo z przodu i z tyłu w kolorze czapki, jednakowe metki.
  { id: 'cap-lifestyle', name: 'Bejsbolówka Lifestyle', category: 'ubrania', pricePln: 170, emoji: '🧢', accent: 'from-slate-500/40 to-slate-900', seed: 111, tag: 'Dillo', graphic: 'logoLifestyle', capColor: '#1f2937', spec: 'Logo okrągłe Lifestyle · małe logo przód/tył w kolorze czapki · metka Dillocrocodillo', prompt: `baseball cap ${style}` },
  { id: 'cap-gold-head', name: 'Bejsbolówka Gold Head', category: 'ubrania', pricePln: 190, emoji: '🧢', accent: 'from-amber-500/40 to-slate-900', seed: 112, tag: 'Dillo', graphic: 'logoGoldHead', capColor: '#111827', spec: 'Złota głowa krokodyla z koroną · napis Dillocrocodillo · małe logo przód/tył w kolorze czapki', prompt: `baseball cap ${style}` },
  { id: 'cap-neon', name: 'Bejsbolówka Neon', category: 'ubrania', pricePln: 210, emoji: '🧢', accent: 'from-sky-500/40 to-slate-900', seed: 113, tag: 'Dillo', graphic: 'logoNeon', capColor: '#0c2a4d', spec: 'Neonowe logo niebieskie · napis Dillo · małe logo przód/tył w kolorze czapki', prompt: `baseball cap ${style}` },
  { id: 'cap-graffiti', name: 'Bejsbolówka Graffiti', category: 'ubrania', pricePln: 230, emoji: '🧢', accent: 'from-yellow-500/40 to-slate-900', seed: 114, tag: 'Dillo', graphic: 'logoGraffiti', capColor: '#18181b', spec: 'Krokodyl graffiti ze złotą koroną · napis Dillo · małe logo przód/tył w kolorze czapki', prompt: `baseball cap ${style}` },
  { id: 'cap-round-gold', name: 'Bejsbolówka Round Gold', category: 'ubrania', pricePln: 250, emoji: '🧢', accent: 'from-amber-400/40 to-slate-900', seed: 115, tag: 'Dillo', graphic: 'logoRoundGold', capColor: '#09090b', spec: 'Okrągłe złote logo z krokodylem · małe logo przód/tył w kolorze czapki · zawieszka papierowa', prompt: `baseball cap ${style}` },
  // Czapki premium 260–300 zł
  { id: 'cap-shield', name: 'Czapka premium Shield', category: 'ubrania', pricePln: 260, emoji: '🧢', accent: 'from-amber-500/40 to-slate-900', seed: 116, tag: 'Premium', graphic: 'logoShield', capColor: '#111827', spec: 'Tarcza Dillocrocodillo ze złotą koroną · małe logo przód/tył w kolorze czapki · jednakowe metki', prompt: `premium cap ${style}` },
  { id: 'cap-crown-banner', name: 'Czapka premium Crown', category: 'ubrania', pricePln: 280, emoji: '🧢', accent: 'from-yellow-400/40 to-slate-900', seed: 117, tag: 'Premium', graphic: 'logoCrownBanner', capColor: '#09090b', spec: 'Krokodyl z koroną i napis Dillocrocodillo · małe logo przód/tył w kolorze czapki', prompt: `premium cap ${style}` },
  { id: 'cap-chrome', name: 'Czapka premium Chrome', category: 'ubrania', pricePln: 300, emoji: '🧢', accent: 'from-slate-300/40 to-slate-900', seed: 118, tag: 'Premium', graphic: 'logoChrome', capColor: '#27272a', spec: 'Chromowany krokodyl w płomieniach · napis Dillocrocodillo · małe logo przód/tył w kolorze czapki', prompt: `premium cap ${style}` },
  { id: 'cap-bones', name: 'Czapka premium Bones', category: 'ubrania', pricePln: 300, emoji: '🧢', accent: 'from-stone-400/40 to-slate-900', seed: 119, tag: 'Premium', graphic: 'logoBones', capColor: '#1c1917', spec: 'Tarcza z krokodylem i kośćmi · napis Dillocrocodillo · małe logo przód/tył w kolorze czapki', prompt: `premium cap ${style}` },
  { id: 'hoodie-mtc', name: 'Bluza MTC Night City', category: 'ubrania', pricePln: 430, emoji: '🧥', accent: 'from-indigo-500/40 to-slate-900', seed: 103, prompt: `dark navy hoodie with glowing cyan city skyline embroidery, ${style}` },
  { id: 'jacket-courier', name: 'Kurtka kuriera MK Express', category: 'ubrania', pricePln: 499, emoji: '🦺', accent: 'from-emerald-500/40 to-slate-900', seed: 104, prompt: `reflective courier jacket with cyan stripes and delivery backpack straps, ${style}` },
  { id: 'sneakers-neon', name: 'Buty Neon Runner', category: 'ubrania', pricePln: 389, emoji: '👟', accent: 'from-fuchsia-500/40 to-slate-900', seed: 105, prompt: `futuristic sneakers with glowing cyan neon sole, ${style}` },
  { id: 'set-medic', name: 'Zestaw medyczny MMT', category: 'ubrania', pricePln: 459, emoji: '🩺', accent: 'from-teal-500/40 to-slate-900', seed: 106, prompt: `medical staff uniform set with stethoscope, teal accents, ${style}` },
  // Przybory
  { id: 'backpack-smart', name: 'Plecak inteligentny MTC', category: 'przybory', pricePln: 399, emoji: '🎒', accent: 'from-cyan-500/40 to-slate-900', seed: 201, tag: 'Smart', prompt: `smart backpack with glowing cyan LED strip and solar panel, ${style}` },
  { id: 'backpack-courier', name: 'Plecak kurierski termiczny', category: 'przybory', pricePln: 299, emoji: '🧳', accent: 'from-orange-500/40 to-slate-900', seed: 202, prompt: `thermal food delivery backpack cube, dark with cyan logo patch, ${style}` },
  { id: 'toolkit', name: 'Zestaw narzędzi montażowych', category: 'przybory', pricePln: 249, emoji: '🧰', accent: 'from-yellow-500/40 to-slate-900', seed: 203, prompt: `professional tool kit case with drill and hand tools, ${style}` },
  { id: 'helmet', name: 'Kask miejski z wizjerem', category: 'przybory', pricePln: 279, emoji: '⛑️', accent: 'from-sky-500/40 to-slate-900', seed: 204, prompt: `urban bike helmet with transparent visor and cyan lights, ${style}` },
  { id: 'glasses-ar', name: 'Okulary AR nawigacyjne', category: 'przybory', pricePln: 899, emoji: '🕶️', accent: 'from-violet-500/40 to-slate-900', seed: 205, tag: 'Smart', prompt: `augmented reality smart glasses with cyan holographic display, ${style}` },
  { id: 'watch-gps', name: 'Zegarek GPS Crew', category: 'przybory', pricePln: 649, emoji: '⌚', accent: 'from-blue-500/40 to-slate-900', seed: 206, tag: 'Smart', prompt: `smartwatch with map navigation on screen, cyan interface, ${style}` },
  // Fanty
  // Pluszaki Dillo (grafiki Mikro): 30 cm 250–320 zł, 40 cm 320–450 zł, 200 cm 1250–1500 zł
  { id: 'plush-green-30', name: 'Pluszak Dillo Green 30 cm', category: 'fanty', pricePln: 250, emoji: '🐊', accent: 'from-green-500/40 to-slate-900', seed: 311, tag: 'Dillo', graphic: 'plushGreen', spec: '30 cm · kurtka skórzana · zawieszka Dillocrocodillo', prompt: `plush crocodile ${style}` },
  { id: 'plush-burgundy-30', name: 'Pluszak Dillo Burgundy 30 cm', category: 'fanty', pricePln: 290, emoji: '🐊', accent: 'from-rose-500/40 to-slate-900', seed: 312, tag: 'Dillo', graphic: 'plushBurgundy', spec: '30 cm · kurtka puffer · zawieszka Dillocrocodillo', prompt: `plush crocodile ${style}` },
  { id: 'plush-white-30', name: 'Pluszak Dillo White Hoodie 30 cm', category: 'fanty', pricePln: 320, emoji: '🐊', accent: 'from-stone-300/40 to-slate-900', seed: 313, tag: 'Dillo', graphic: 'plushWhite', spec: '30 cm · biała bluza DilloCrocoDillo · zawieszka Dillocrocodillo', prompt: `plush crocodile ${style}` },
  { id: 'plush-tactical-40', name: 'Pluszak Dillo Tactical 40 cm', category: 'fanty', pricePln: 320, emoji: '🐊', accent: 'from-emerald-600/40 to-slate-900', seed: 314, tag: 'Dillo', graphic: 'plushTactical', spec: '40 cm · strój taktyczny · zawieszka Dillocrocodillo', prompt: `plush crocodile ${style}` },
  { id: 'plush-pinstripe-40', name: 'Pluszak Dillo Pinstripe 40 cm', category: 'fanty', pricePln: 380, emoji: '🐊', accent: 'from-slate-400/40 to-slate-900', seed: 315, tag: 'Dillo', graphic: 'plushPinstripe', spec: '40 cm · garnitur w prążki · zawieszka Dillocrocodillo', prompt: `plush crocodile ${style}` },
  { id: 'plush-neon-40', name: 'Pluszak Dillo Neon 40 cm', category: 'fanty', pricePln: 450, emoji: '🐊', accent: 'from-sky-500/40 to-slate-900', seed: 316, tag: 'Dillo', graphic: 'plushNeon', spec: '40 cm · niebieski, strój z neonowymi liniami · zawieszka Dillocrocodillo', prompt: `plush crocodile ${style}` },
  { id: 'plush-monk-200', name: 'Pluszak Dillo Monk 200 cm', category: 'fanty', pricePln: 1250, emoji: '🐊', accent: 'from-amber-500/40 to-slate-900', seed: 317, tag: 'Dillo', graphic: 'plushMonk', spec: '200 cm · czarny, pomarańczowa szata · zawieszka Dillocrocodillo', prompt: `plush crocodile ${style}` },
  { id: 'plush-silver-200', name: 'Pluszak Dillo Silver Suit 200 cm', category: 'fanty', pricePln: 1500, emoji: '🐊', accent: 'from-slate-300/40 to-slate-900', seed: 318, tag: 'Dillo', graphic: 'plushSilver', spec: '200 cm · srebrny garnitur · zawieszka Dillocrocodillo', prompt: `plush crocodile ${style}` },
  { id: 'pin-crown', name: 'Przypinka korona MTC', category: 'fanty', pricePln: 49, emoji: '👑', accent: 'from-amber-400/40 to-slate-900', seed: 302, prompt: `gold crown enamel pin badge, premium, ${style}` },
  { id: 'drone', name: 'Dron towarzyszący', category: 'fanty', pricePln: 1299, emoji: '🛸', accent: 'from-cyan-400/40 to-slate-900', seed: 303, tag: 'Smart', prompt: `small companion drone with cyan glowing ring lights, ${style}` },
  { id: 'lamp-globe', name: 'Lampa globus 192 stolice', category: 'fanty', pricePln: 349, emoji: '🌍', accent: 'from-sky-400/40 to-slate-900', seed: 304, prompt: `glowing holographic globe lamp with city lights and orbit rings, ${style}` },
  { id: 'skin-galaxy', name: 'Skin awatara Galaktyka', category: 'fanty', pricePln: 99, emoji: '✨', accent: 'from-purple-500/40 to-slate-900', seed: 305, prompt: `galaxy starfield avatar outfit skin with glowing nebula pattern, ${style}` },
  { id: 'trail-neon', name: 'Ślad neonowy za awatarem', category: 'fanty', pricePln: 59, emoji: '💫', accent: 'from-pink-500/40 to-slate-900', seed: 306, prompt: `neon light trail effect swirling cyan and magenta, game cosmetic, ${style}` },
  // Pojazdy
  { id: 'bike-city', name: 'Rowerek miejski MK', category: 'pojazdy', pricePln: 1499, emoji: '🚲', accent: 'from-emerald-500/40 to-slate-900', seed: 401, prompt: `modern city bicycle with cyan frame accents and cargo rack, ${style}` },
  { id: 'scooter-e', name: 'Hulajnoga elektryczna', category: 'pojazdy', pricePln: 1199, emoji: '🛴', accent: 'from-cyan-500/40 to-slate-900', seed: 402, tag: 'Smart', prompt: `electric scooter with glowing cyan deck lights, ${style}` },
  { id: 'skate-e', name: 'Deskorolka elektryczna', category: 'pojazdy', pricePln: 999, emoji: '🛹', accent: 'from-orange-500/40 to-slate-900', seed: 403, prompt: `electric skateboard with neon underglow, ${style}` },
  { id: 'car-mtc', name: 'Auto miejskie MTC', category: 'pojazdy', pricePln: 4999, emoji: '🚗', accent: 'from-red-500/40 to-slate-900', seed: 404, prompt: `compact futuristic city car, dark navy with cyan light strip, ${style}` },
];

export function avatarItemImageUrl(item: AvatarItem): string {
  if (item.graphic) return DILLO_GRAPHICS[item.graphic];
  const q = encodeURIComponent(item.prompt);
  return `https://image.pollinations.ai/prompt/${q}?width=512&height=384&seed=${item.seed}&nologo=true`;
}
