import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { CITIES, type CityId, type Listing, type ListingCategory } from '../types';

interface CreateListingModalProps {
  open: boolean;
  defaultCityId: CityId;
  defaultCategory?: ListingCategory;
  onClose: () => void;
  onCreated: (listing: Listing) => void;
}

export const CreateListingModal: React.FC<CreateListingModalProps> = ({
  open,
  defaultCityId,
  defaultCategory = 'zlecenia',
  onClose,
  onCreated,
}) => {
  const [category, setCategory] = useState<ListingCategory>(defaultCategory);
  const [cityId, setCityId] = useState<CityId>(defaultCityId);
  const [title, setTitle] = useState('');
  const [street, setStreet] = useState('');
  const [price, setPrice] = useState('220');
  const [durationLabel, setDurationLabel] = useState('Jednorazowe · 4 godz.');
  const [description, setDescription] = useState('');
  const [authorName, setAuthorName] = useState('Ty');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const selectedCity = CITIES.find((c) => c.id === cityId) ?? CITIES[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 3) {
      setError('Wpisz krótki tytuł ogłoszenia (min. 3 znaki).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          cityId,
          title: title.trim(),
          street: street.trim() || selectedCity.district,
          price: Number(price) || 150,
          currency: selectedCity.currency,
          durationLabel: durationLabel.trim() || 'Jednorazowe · od zaraz',
          description: description.trim(),
          authorName: authorName.trim() || 'Ty',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Nie udało się dodać ogłoszenia.');
        return;
      }
      onCreated(data.listing as Listing);
      setTitle('');
      setStreet('');
      setDescription('');
      onClose();
    } catch {
      setError('Błąd połączenia z serwerem. Spróbuj ponownie.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-white/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Dodaj nowe ogłoszenie"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto custom-scroll rounded-2xl border border-emerald-100 bg-white/95 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Dodaj ogłoszenie</h2>
            <p className="mt-1 text-xs text-slate-600">
              Pinezka pojawi się od razu na żywo w wybranym mieście 3D.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij formularz"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-100 text-slate-700 transition-colors hover:bg-white/95 hover:text-emerald-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Category segmented control */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/95 p-1">
            {(
              [
                { id: 'zlecenia', label: 'Zlecenie' },
                { id: 'noclegi', label: 'Nocleg' },
                { id: 'komunikacja', label: 'Transport' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`h-9 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  category === tab.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-700 hover:text-emerald-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Miasto 3D</span>
              <select
                value={cityId}
                onChange={(e) => setCityId(e.target.value as CityId)}
                className="h-10 w-full rounded-xl border border-emerald-100 bg-white/95 px-3 text-sm text-slate-900 focus:border-emerald-400 focus:outline-none"
              >
                {CITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.country})
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">
                Stawka ({selectedCity.currency})
              </span>
              <input
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="h-10 w-full rounded-xl border border-emerald-100 bg-white/95 px-3 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-400 focus:outline-none"
                required
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Tytuł ogłoszenia</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="np. Pomoc przy rozładunku busa dziś o 16:00"
              className="h-10 w-full rounded-xl border border-emerald-100 bg-white/95 px-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              required
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Ulica / dzielnica</span>
              <input
                type="text"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder={selectedCity.district}
                className="h-10 w-full rounded-xl border border-emerald-100 bg-white/95 px-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Czas trwania</span>
              <input
                type="text"
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                placeholder="Jednorazowe · 4 godz."
                className="h-10 w-full rounded-xl border border-emerald-100 bg-white/95 px-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Twoja nazwa</span>
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Imię lub pseudonim"
              className="h-10 w-full rounded-xl border border-emerald-100 bg-white/95 px-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Szczegóły</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Napisz krótko, co jest do zrobienia, kiedy rozliczenie i gdzie się spotkać."
              className="w-full resize-none rounded-xl border border-emerald-100 bg-white/95 p-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </label>

          {error && (
            <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-emerald-100 px-4 text-xs font-medium text-slate-700 transition-colors hover:bg-white/95 hover:text-emerald-700"
            >
              Anuluj
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex h-10 items-center gap-1.5 rounded-xl bg-amber-500 px-5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>{submitting ? 'Publikowanie...' : 'Opublikuj na mapie'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
