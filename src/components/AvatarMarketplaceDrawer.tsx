import React, { useEffect, useMemo, useState } from 'react';
import {
  Check, ChevronDown, ChevronUp, Minus, Plus, Search, Shirt, ShoppingBag, Sparkles, Trash2, X,
} from 'lucide-react';
import {
  AVATAR_CATEGORIES, AVATAR_ITEMS, avatarItemImageUrl,
  type AvatarCategory, type AvatarItem,
} from '../data/avatarMarketplace';

interface Props {
  open: boolean;
  onClose: () => void;
}

type TileId = AvatarCategory | 'cart' | 'avatar';

const CART_KEY = 'mtc-avatar-cart-v1';
const EQUIPPED_KEY = 'mtc-avatar-equipped-v1';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function ItemImage({ item }: { item: AvatarItem }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (failed) {
    return (
      <div className={`flex h-28 w-full items-center justify-center bg-gradient-to-br ${item.accent} text-5xl`} aria-hidden>
        {item.emoji}
      </div>
    );
  }
  return (
    <div className={`relative h-28 w-full overflow-hidden bg-gradient-to-br ${item.accent}`}>
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center text-5xl" aria-hidden>{item.emoji}</div>
      )}
      <img
        src={avatarItemImageUrl(item)}
        alt={item.name}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}

export function AvatarMarketplaceDrawer({ open, onClose }: Props) {
  const [openTile, setOpenTile] = useState<TileId | null>('ubrania');
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState<Record<string, number>>(() => loadJson(CART_KEY, {}));
  const [equipped, setEquipped] = useState<string[]>(() => loadJson(EQUIPPED_KEY, []));
  const [ordered, setOrdered] = useState(false);

  useEffect(() => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* ignore */ } }, [cart]);
  useEffect(() => { try { localStorage.setItem(EQUIPPED_KEY, JSON.stringify(equipped)); } catch { /* ignore */ } }, [equipped]);

  const cartEntries = useMemo(
    () => Object.entries(cart)
      .map(([id, qty]) => ({ item: AVATAR_ITEMS.find((i) => i.id === id), qty }))
      .filter((e): e is { item: AvatarItem; qty: number } => Boolean(e.item) && e.qty > 0),
    [cart],
  );
  const cartCount = cartEntries.reduce((s, e) => s + e.qty, 0);
  const cartTotal = cartEntries.reduce((s, e) => s + e.qty * e.item.pricePln, 0);

  const visibleItems = (cat: AvatarCategory) => {
    const q = query.trim().toLowerCase();
    return AVATAR_ITEMS.filter(
      (i) => i.category === cat && (!q || i.name.toLowerCase().includes(q)),
    );
  };

  const addToCart = (id: string) => { setOrdered(false); setCart((c) => ({ ...c, [id]: (c[id] ?? 0) + 1 })); };
  const setQty = (id: string, qty: number) =>
    setCart((c) => { const next = { ...c }; if (qty <= 0) delete next[id]; else next[id] = qty; return next; });
  const toggleEquipped = (id: string) =>
    setEquipped((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]));

  if (!open) return null;

  const tileHeader = (id: TileId, title: string, subtitle: string, icon: React.ReactNode) => {
    const isOpen = openTile === id;
    return (
      <button type="button" onClick={() => setOpenTile(isOpen ? null : id)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
        <span className="flex items-center gap-2.5">
          {icon}
          <span>
            <span className="block text-sm font-semibold text-slate-900">{title}</span>
            <span className="block text-[11px] text-slate-600">{subtitle}</span>
          </span>
        </span>
        {isOpen ? <ChevronUp className="h-4 w-4 text-emerald-700" /> : <ChevronDown className="h-4 w-4 text-emerald-700" />}
      </button>
    );
  };

  const tileWrap = (id: TileId, title: string, subtitle: string, icon: React.ReactNode, children: React.ReactNode) => (
    <div key={id} className="overflow-hidden rounded-2xl border border-emerald-100 bg-white/95">
      {tileHeader(id, title, subtitle, icon)}
      {openTile === id && <div className="border-t border-emerald-100 px-4 py-3">{children}</div>}
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-white/95 sm:items-center" role="dialog" aria-label="Marketplace awatara">
      <div className="custom-scroll max-h-[88dvh] w-[min(760px,96vw)] overflow-y-auto rounded-2xl border border-emerald-100 bg-white/95 p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShoppingBag className="h-4 w-4 text-emerald-700" /> Marketplace awatara
            </div>
            <div className="text-[11px] text-slate-600">
              Ubrania, przybory i fanty dla Twojego awatara · ceny demo, bez prawdziwej płatności
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Zamknij"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-100 text-slate-700 hover:text-emerald-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
          <input value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Szukaj ubrań, przyborów, fantów..."
            className="h-10 w-full rounded-xl border border-emerald-100 bg-white/95 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none" />
        </div>

        <div className="flex flex-col gap-2.5">
          {AVATAR_CATEGORIES.map((cat) =>
            tileWrap(
              cat.id,
              `${cat.label} · ${visibleItems(cat.id).length}`,
              cat.hint,
              <Shirt className="h-4 w-4 shrink-0 text-emerald-700" />,
              visibleItems(cat.id).length === 0 ? (
                <p className="py-2 text-xs text-slate-600">Brak produktów dla zapytania.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {visibleItems(cat.id).map((item) => {
                    const isEquipped = equipped.includes(item.id);
                    return (
                      <article key={item.id}
                        className="overflow-hidden rounded-xl border border-emerald-100 bg-white/95 transition-colors hover:border-emerald-400/60">
                        <div className="relative">
                          <ItemImage item={item} />
                          {item.tag && (
                            <span className="absolute left-2 top-2 rounded-full border border-emerald-400/50 bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                              {item.tag}
                            </span>
                          )}
                          {item.capColor && (
                            <span className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full border border-emerald-100 bg-white/95 py-0.5 pl-1 pr-2 text-[10px] font-semibold text-slate-800">
                              <span className="h-3.5 w-3.5 rounded-full border border-slate-500" style={{ backgroundColor: item.capColor }} />
                              logo przód/tył
                            </span>
                          )}
                          {isEquipped && (
                            <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full border border-emerald-400/50 bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                              <Check className="h-3 w-3" /> Założone
                            </span>
                          )}
                        </div>
                        <div className="p-2.5">
                          <h3 className="min-h-8 text-xs font-semibold leading-tight text-slate-900">{item.name}</h3>
                          {item.spec && <p className="mt-1 text-[10px] leading-snug text-slate-600">{item.spec}</p>}
                          <div className="mt-1 font-mono text-sm font-bold text-amber-400">{item.pricePln} zł</div>
                          <div className="mt-2 flex gap-1.5">
                            <button type="button" onClick={() => addToCart(item.id)}
                              className="h-8 flex-1 rounded-lg bg-emerald-500 text-[11px] font-bold text-slate-950 transition-colors hover:bg-emerald-400">
                              Do koszyka
                            </button>
                            <button type="button" onClick={() => toggleEquipped(item.id)}
                              className={`h-8 rounded-lg border px-2 text-[11px] font-semibold transition-colors ${
                                isEquipped
                                  ? 'border-emerald-400/60 text-emerald-300'
                                  : 'border-emerald-100 text-slate-700 hover:border-emerald-400/60 hover:text-emerald-700'
                              }`}>
                              {isEquipped ? 'Zdejmij' : 'Załóż'}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ),
            ),
          )}

          {tileWrap(
            'avatar',
            `Twój awatar · założone: ${equipped.length}`,
            'Podgląd wyposażenia awatara',
            <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />,
            equipped.length === 0 ? (
              <p className="py-2 text-xs text-slate-600">
                Nic jeszcze nie założono — wybierz produkt i kliknij „Załóż”.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {equipped.map((id) => {
                  const item = AVATAR_ITEMS.find((i) => i.id === id);
                  if (!item) return null;
                  return (
                    <button key={id} type="button" onClick={() => toggleEquipped(id)}
                      className="flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-800">
                      <span aria-hidden>{item.emoji}</span> {item.name} <X className="h-3 w-3" />
                    </button>
                  );
                })}
              </div>
            ),
          )}

          {tileWrap(
            'cart',
            `Koszyk · ${cartCount} szt. · ${cartTotal} zł`,
            'Zamówienie demo — bez prawdziwej płatności',
            <ShoppingBag className="h-4 w-4 shrink-0 text-emerald-700" />,
            ordered ? (
              <p className="py-2 text-sm text-emerald-300">
                Dziękujemy! Zamówienie demo przyjęte. Jak będziemy w strefie naborów pracowniczych, na pewno się odezwiemy.
              </p>
            ) : cartEntries.length === 0 ? (
              <p className="py-2 text-xs text-slate-600">Koszyk jest pusty.</p>
            ) : (
              <div>
                <ul className="flex flex-col gap-1.5">
                  {cartEntries.map(({ item, qty }) => (
                    <li key={item.id}
                      className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-white/95 px-3 py-2 text-xs text-slate-800">
                      <span className="text-base" aria-hidden>{item.emoji}</span>
                      <span className="min-w-0 flex-1 truncate">{item.name}</span>
                      <span className="flex items-center gap-1">
                        <button type="button" aria-label="Mniej" onClick={() => setQty(item.id, qty - 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-emerald-100 hover:border-emerald-400/60">
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center font-mono">{qty}</span>
                        <button type="button" aria-label="Więcej" onClick={() => setQty(item.id, qty + 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-emerald-100 hover:border-emerald-400/60">
                          <Plus className="h-3 w-3" />
                        </button>
                      </span>
                      <span className="w-16 text-right font-mono font-semibold text-amber-400">{qty * item.pricePln} zł</span>
                      <button type="button" aria-label="Usuń" onClick={() => setQty(item.id, 0)}
                        className="text-slate-600 hover:text-red-400">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">Razem: <span className="font-mono text-amber-400">{cartTotal} zł</span></span>
                  <button type="button"
                    onClick={() => { setCart({}); setOrdered(true); }}
                    className="h-9 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400">
                    Zamów (demo)
                  </button>
                </div>
              </div>
            ),
          )}
        </div>

        <p className="mt-3 text-[11px] text-slate-500">
          Grafiki produktów generowane darmowym generatorem Pollinations; przy braku połączenia pokazujemy grafikę zastępczą.
        </p>
      </div>
    </div>
  );
}
