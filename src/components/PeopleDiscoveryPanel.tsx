import React from 'react';
import { MessageSquare, Video, MapPin, Globe2, X } from 'lucide-react';
import type { PersonProfile } from '../types';

interface PeopleDiscoveryPanelProps {
  open: boolean;
  people: PersonProfile[];
  onClose: () => void;
  onMessagePerson: (person: PersonProfile) => void;
  onVideoPerson: (person: PersonProfile) => void;
}

export const PeopleDiscoveryPanel: React.FC<PeopleDiscoveryPanelProps> = ({
  open,
  people,
  onClose,
  onMessagePerson,
  onVideoPerson,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-white/70 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-label="Ludzie w okolicy"
    >
      <div className="flex max-h-[86vh] w-full max-w-4xl flex-col rounded-t-2xl border border-emerald-100 bg-white/95 shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-emerald-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Szukaj ludzi i wykonawców</h2>
            <p className="text-xs text-slate-600">
              Poznawaj osoby w okolicy przed wyjazdem i rozmawiaj z tłumaczeniem na żywo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij listę osób"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-100 text-slate-700 transition-colors hover:bg-white/95 hover:text-emerald-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto custom-scroll p-5 sm:grid-cols-2 lg:grid-cols-3">
          {people.map((person) => (
            <article
              key={person.id}
              className="flex flex-col justify-between rounded-xl border border-emerald-100 bg-white p-4 transition-colors hover:border-emerald-100"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-base font-bold text-slate-900"
                    style={{ backgroundColor: person.shirtColor }}
                  >
                    {person.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-slate-900">{person.name}</h3>
                    <p className="truncate text-xs text-slate-600">{person.role}</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 text-slate-700">
                    <MapPin className="h-3 w-3 text-emerald-700" />
                    {person.cityName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{person.distanceKm.toFixed(1)} km</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 uppercase text-amber-700">
                    <Globe2 className="h-3 w-3" />
                    {person.language}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-700 line-clamp-3">
                  {person.bio}
                </p>

                <p className="mt-2.5 text-[11px] text-slate-600">
                  {person.skills.join(' · ')}
                </p>
              </div>

              <div className="mt-4 border-t border-emerald-100 pt-3">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="font-mono font-medium text-amber-400 tabular-nums">
                    {person.rateLabel}
                  </span>
                  <span className="text-slate-600">{person.completedGigs} zleceń</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onMessagePerson(person)}
                    className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Czat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onVideoPerson(person)}
                    className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-100 bg-white/95 px-3 text-xs font-medium text-slate-900 transition-colors hover:border-amber-400/60"
                  >
                    <Video className="h-3.5 w-3.5 text-amber-400" />
                    <span>Wideo</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
