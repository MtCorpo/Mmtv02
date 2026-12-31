// Marketplace awatara MTC: ubrania, przybory i fanty/gadżety.
// Ceny demo (do decyzji Mikro) — bez prawdziwej płatności.
// Grafiki: darmowy generator Pollinations (bez klucza) + fallback w komponencie.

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
  { id: 'tee-chapter', name: 'Koszulka Chapter Dillo', category: 'ubrania', pricePln: 350, emoji: '👕', accent: 'from-cyan-500/40 to-slate-900', seed: 101, tag: 'Dillo', prompt: `black premium t-shirt with embroidered crocodile crown logo on chest, streetwear, ${style}` },
  { id: 'cap-crown', name: 'Czapka z koroną', category: 'ubrania', pricePln: 240, emoji: '🧢', accent: 'from-amber-500/40 to-slate-900', seed: 102, tag: 'Dillo', prompt: `black snapback cap with small embroidered gold crown on side, streetwear, ${style}` },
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
  { id: 'plush-dillo', name: 'Maskotka Dillo Crocodillo', category: 'fanty', pricePln: 300, emoji: '🐊', accent: 'from-green-500/40 to-slate-900', seed: 301, tag: 'Dillo', prompt: `cute plush crocodile toy wearing small gold crown, ${style}` },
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
  const q = encodeURIComponent(item.prompt);
  return `https://image.pollinations.ai/prompt/${q}?width=512&height=384&seed=${item.seed}&nologo=true`;
}
