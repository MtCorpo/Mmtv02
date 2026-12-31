import React from 'react';
import {
  X,
  Trophy,
  Star,
  CheckCircle2,
  MapPin,
  Plane,
  Zap,
  ArrowRight,
  Globe2,
} from 'lucide-react';
import {
  CITIES,
  type CityId,
  type CityZone,
  type PlayerProgress,
  type TravelMode,
} from '../types';
import { getPlayerLevel, MISSIONS, type MissionDef } from '../missions';

interface MissionsDrawerProps {
  open: boolean;
  currentCityId: CityId;
  progress: PlayerProgress;
  onClose: () => void;
  onTravelCity: (cityId: CityId) => void;
  onJump: (jump: NonNullable<MissionDef['jumpTo']>) => void;
  onOpenGlobe: () => void;
}

export const MissionsDrawer: React.FC<MissionsDrawerProps> = ({
  open,
  currentCityId,
  progress,
  onClose,
  onTravelCity,
  onJump,
  onOpenGlobe,
}) => {
  if (!open) return null;

  const { level, nextLevelPts, pct } = getPlayerLevel(progress.points);
  const completedCount = progress.completedMissionIds.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-white/95 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Misje, punkty i podróże po świecie"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-emerald-100 bg-white/95 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-emerald-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Misje i Podróże</h2>
              <p className="text-xs text-slate-600">
                Poziom {level} · {completedCount}/{MISSIONS.length} ukończonych misji
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-100 text-slate-700 hover:bg-white/95 hover:text-emerald-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Player Stats Strip */}
        <div className="grid grid-cols-3 gap-3 border-b border-emerald-100 bg-white/95 px-5 py-3.5">
          <div>
            <div className="text-[11px] font-medium text-slate-600">Punkty</div>
            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-lg font-bold text-amber-400 tabular-nums">
              <Star className="h-4 w-4 fill-amber-400" />
              {progress.points}
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/95">
              <div
                className="h-full rounded-full bg-amber-400 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="mt-1 text-[10px] text-slate-500 tabular-nums">
              Do LVL {level + 1}: {nextLevelPts - progress.points} pkt
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-slate-600">Energia / Życie</div>
            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-lg font-bold text-emerald-400 tabular-nums">
              <Zap className="h-4 w-4 fill-emerald-400" />
              {Math.round(progress.energy)}%
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/95">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${Math.round(progress.energy)}%` }}
              />
            </div>
            <div className="mt-1 text-[10px] text-slate-500">
              Odnowa na Rynku
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-slate-600">Zebrane gwiazdy</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-emerald-700 tabular-nums">
              {progress.coinsCollected}
            </div>
            <div className="mt-2 text-[11px] text-slate-600">
              Odwiedzone miasta:{' '}
              <span className="font-mono font-semibold text-slate-900">
                {progress.visitedCities.length}/{CITIES.length}
              </span>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Quick World Travel */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-700">
                <Plane className="h-3.5 w-3.5 text-emerald-700" />
                <span>Szybka podróż po świecie</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGlobe();
                }}
                className="flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-700"
              >
                <Globe2 className="h-3.5 w-3.5" />
                <span>Widok Globu 3D</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CITIES.map((c) => {
                const visited = progress.visitedCities.includes(c.id);
                const isCurrent = c.id === currentCityId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onTravelCity(c.id);
                      onClose();
                    }}
                    className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-colors ${
                      isCurrent
                        ? 'border-emerald-400 bg-emerald-500/15'
                        : 'border-emerald-100 bg-white/95 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <MapPin className={`h-3.5 w-3.5 ${isCurrent ? 'text-emerald-700' : 'text-slate-600'}`} />
                      {visited && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                    </div>
                    <div className="mt-1.5 text-xs font-semibold text-slate-900">{c.name}</div>
                    <div className="text-[10px] text-slate-600">{c.country}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Missions List */}
          <section>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-700">
              Twoje misje
            </h3>
            <div className="space-y-2.5">
              {MISSIONS.map((m) => {
                const done = progress.completedMissionIds.includes(m.id);
                const current = m.getValue(progress);
                const barPct = Math.min(100, (current / m.target) * 100);
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                      done
                        ? 'border-emerald-500/40 bg-emerald-50'
                        : 'border-emerald-100 bg-white/95'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <Star className="h-4 w-4 shrink-0 text-amber-400" />
                        )}
                        <span className="truncate text-sm font-semibold text-slate-900">
                          {m.title}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] font-semibold text-amber-700">
                          +{m.rewardPts} pkt
                        </span>
                      </div>
                      <p className="mt-0.5 pl-6 text-xs text-slate-600">{m.description}</p>
                      <div className="mt-2 flex items-center gap-2 pl-6">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/95">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              done ? 'bg-emerald-400' : 'bg-emerald-400'
                            }`}
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-slate-600 tabular-nums">
                          {current}/{m.target}
                        </span>
                      </div>
                    </div>

                    {!done && m.jumpTo && m.actionLabel && (
                      <button
                        type="button"
                        onClick={() => {
                          onJump(m.jumpTo!);
                          onClose();
                        }}
                        className="ml-6 flex h-8 shrink-0 items-center justify-center gap-1 rounded-lg bg-emerald-500/20 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-500/30 sm:ml-0"
                      >
                        <span>{m.actionLabel}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export type { CityZone, TravelMode };
