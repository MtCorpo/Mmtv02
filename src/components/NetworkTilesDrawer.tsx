import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Globe2, MapPin, Search, Warehouse, X } from 'lucide-react';
import { WORLD_CAPITALS, type WorldCapital } from '../data/worldCapitals';

interface Props {
  open: boolean;
  onClose: () => void;
  onSelectCapital?: (capital: WorldCapital) => void;
}

type TileId = 'capitals' | 'hubs' | 'locales';

function Tile({
  id, title, subtitle, openTile, setOpenTile, children,
}: {
  id: TileId; title: string; subtitle: string;
  openTile: TileId | null; setOpenTile: (t: TileId | null) => void;
  children: React.ReactNode;
}) {
  const open = openTile === id;
  return (
    <div className="rounded-2xl border border-emerald-100 bg-white/95">
      <button type="button" onClick={() => setOpenTile(open ? null : id)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
        <span>
          <span className="block text-sm font-semibold text-slate-900">{title}</span>
          <span className="block text-[11px] text-slate-600">{subtitle}</span>
        </span>
        {open ? <ChevronUp className="h-4 w-4 text-emerald-700" /> : <ChevronDown className="h-4 w-4 text-emerald-700" />}
      </button>
      {open && <div className="border-t border-emerald-100 px-4 py-3">{children}</div>}
    </div>
  );
}

const searchBox = 'h-10 w-full rounded-xl border border-emerald-100 bg-white/95 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none';

export function NetworkTilesDrawer({ open, onClose, onSelectCapital }: Props) {
  const [openTile, setOpenTile] = useState<TileId | null>(null);
  const [capitalQuery, setCapitalQuery] = useState('');
  const [hubQuery, setHubQuery] = useState('');
  const [selected, setSelected] = useState<WorldCapital>(
    () => WORLD_CAPITALS.find((c) => c.code === 'PL') ?? WORLD_CAPITALS[0],
  );

  const capitals = useMemo(() => {
    const q = capitalQuery.trim().toLowerCase();
    const list = q
      ? WORLD_CAPITALS.filter((c) => `${c.country} ${c.capital} ${c.region}`.toLowerCase().includes(q))
      : WORLD_CAPITALS;
    return list.slice(0, 60);
  }, [capitalQuery]);

  // Sieć dla każdego kraju: 50 hubów, każdy hub = 3 lokale (razem 150 lokali).
  const hubs = useMemo(
    () =>
      Array.from({ length: 50 }, (_, i) => ({
        id: `${selected.code}-H${String(i + 1).padStart(2, '0')}`,
        name: `Hub ${selected.capital} ${i + 1}`,
        locales: [1, 2, 3].map((n) => ({
          id: `${selected.code}-H${String(i + 1).padStart(2, '0')}-L${n}`,
          name: `Lokal ${i + 1}.${n} · ${selected.country}`,
        })),
      })),
    [selected],
  );

  const visibleHubs = useMemo(() => {
    const q = hubQuery.trim().toLowerCase();
    const list = q ? hubs.filter((h) => `${h.id} ${h.name}`.toLowerCase().includes(q)) : hubs;
    return list.slice(0, 30);
  }, [hubs, hubQuery]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-white/95 sm:items-center" role="dialog" aria-label="Sieć hubów i stolic">
      <div className="max-h-[88dvh] w-[min(720px,96vw)] overflow-y-auto rounded-2xl border border-emerald-100 bg-white/95 p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-slate-900">Sieć MTC · {selected.country}</div>
            <div className="text-[11px] text-slate-600">
              50 hubów · 150 lokali w każdym kraju · {WORLD_CAPITALS.length} stolic
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Zamknij"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-100 text-slate-700 hover:text-emerald-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          <Tile id="capitals" title={`192 stolice`} subtitle="Wyszukiwarka krajów i stolic — wybierz kraj sieci"
            openTile={openTile} setOpenTile={setOpenTile}>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
              <input value={capitalQuery} onChange={(e) => setCapitalQuery(e.target.value)}
                placeholder="Szukaj kraju lub stolicy..." className={searchBox} />
            </div>
            <div className="mt-2 grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
              {capitals.map((c) => (
                <button key={c.code} type="button"
                  onClick={() => { setSelected(c); onSelectCapital?.(c); }}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                    c.code === selected.code
                      ? 'border-emerald-400/70 bg-emerald-500/15 text-white'
                      : 'border-emerald-100 bg-white/95 text-slate-700 hover:border-emerald-400/50'
                  }`}>
                  <Globe2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  <span className="min-w-0 truncate">{c.capital} · {c.country}</span>
                  <span className="ml-auto shrink-0 font-mono text-[10px] text-slate-500">50/150</span>
                </button>
              ))}
              {capitals.length === 0 && <p className="py-2 text-xs text-slate-600">Brak wyników.</p>}
            </div>
          </Tile>

          <Tile id="hubs" title={`50 hubów · ${selected.country}`} subtitle="Wyszukiwarka hubów sieci w wybranym kraju"
            openTile={openTile} setOpenTile={setOpenTile}>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
              <input value={hubQuery} onChange={(e) => setHubQuery(e.target.value)}
                placeholder="Szukaj huba..." className={searchBox} />
            </div>
            <div className="mt-2 grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
              {visibleHubs.map((h) => (
                <div key={h.id} className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-white/95 px-3 py-2 text-xs text-slate-700">
                  <Warehouse className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span className="truncate">{h.name}</span>
                  <span className="ml-auto shrink-0 font-mono text-[10px] text-slate-500">{h.id}</span>
                </div>
              ))}
              {visibleHubs.length === 0 && <p className="py-2 text-xs text-slate-600">Brak hubów dla zapytania.</p>}
            </div>
          </Tile>

          <Tile id="locales" title={`150 lokali · ${selected.country}`} subtitle="3 lokale na każdy z 50 hubów"
            openTile={openTile} setOpenTile={setOpenTile}>
            <div className="grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-3">
              {hubs.flatMap((h) => h.locales).slice(0, 90).map((l) => (
                <div key={l.id} className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-white/95 px-3 py-2 text-xs text-slate-700">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span className="truncate">{l.name}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Pokazano 90 z 150 lokali — pełna lista generowana dla kraju {selected.country} (50 hubów × 3 lokale).
            </p>
          </Tile>
        </div>
      </div>
    </div>
  );
}
