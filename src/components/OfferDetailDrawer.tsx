import React from 'react';
import {
  X,
  MapPin,
  Clock,
  CheckCircle2,
  MessageSquare,
  Video,
  Users,
  Briefcase,
  Home,
  Bus,
} from 'lucide-react';
import type { Listing } from '../types';

interface OfferDetailDrawerProps {
  listing: Listing | null;
  accepting: boolean;
  onClose: () => void;
  onAccept: (listing: Listing) => void;
  onOpenChat: (listing: Listing) => void;
  onOpenVideo: (listing: Listing) => void;
}

export const OfferDetailDrawer: React.FC<OfferDetailDrawerProps> = ({
  listing,
  accepting,
  onClose,
  onAccept,
  onOpenChat,
  onOpenVideo,
}) => {
  if (!listing) return null;

  const CategoryIcon =
    listing.category === 'zlecenia'
      ? Briefcase
      : listing.category === 'noclegi'
        ? Home
        : Bus;

  const categoryLabel =
    listing.category === 'zlecenia'
      ? 'Zlecenie tymczasowe'
      : listing.category === 'noclegi'
        ? 'Nocleg krótkoterminowy'
        : 'Komunikacja i przejazd';

  const ctaLabel = listing.acceptedByMe
    ? 'Zgłoszenie wysłane'
    : listing.category === 'zlecenia'
      ? 'Przyjmij zlecenie'
      : listing.category === 'noclegi'
        ? 'Rezerwuj termin'
        : 'Zarezerwuj miejsce';

  return (
    <div
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md rounded-2xl border border-emerald-100 bg-white/95 p-5 shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:mx-0 sm:w-[390px]"
      role="dialog"
      aria-label="Szczegóły ogłoszenia"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <CategoryIcon className="h-3.5 w-3.5 shrink-0" />
            <span>{categoryLabel}</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-slate-600 uppercase">{listing.authorLang}</span>
          </div>
          <h2 className="mt-1.5 text-lg font-semibold leading-snug text-slate-900">
            {listing.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Zamknij szczegóły"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-100 text-slate-700 transition-colors hover:bg-white/95 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Price & Key metadata */}
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3 border-y border-emerald-100 py-3">
        <div>
          <span className="font-mono text-2xl font-semibold text-amber-400 tabular-nums">
            {listing.price} {listing.currency}
          </span>
          <span className="ml-2 text-xs text-slate-600">bez pośredników</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-700">
          <Users className="h-3.5 w-3.5 text-slate-600" />
          <span className="font-mono tabular-nums">{listing.applicantsCount}</span>
          <span>zgłoszeń</span>
        </div>
      </div>

      <p className="mt-3.5 text-sm leading-relaxed text-slate-700">{listing.description}</p>

      <div className="mt-4 space-y-2 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
          <span className="text-slate-800">{listing.cityName}, {listing.street}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{listing.distanceKm.toFixed(1)} km</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>{listing.durationLabel}</span>
          <span aria-hidden="true">·</span>
          <span>Autor: <strong className="font-medium text-slate-800">{listing.authorName}</strong></span>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2.5">
        <button
          type="button"
          disabled={accepting || listing.acceptedByMe}
          onClick={() => onAccept(listing)}
          className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
            listing.acceptedByMe
              ? 'border border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
              : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-60'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>{accepting ? 'Wysyłanie...' : ctaLabel}</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onOpenChat(listing)}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-400/60 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <MessageSquare className="h-4 w-4 shrink-0 text-emerald-700" />
            <span className="truncate">Napisz do autora</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenVideo(listing)}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-white/95 px-3 text-xs font-semibold text-slate-900 transition-colors hover:border-amber-400/60 hover:bg-white/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <Video className="h-4 w-4 shrink-0 text-amber-400" />
            <span className="whitespace-nowrap">Wideo tłumacz</span>
          </button>
        </div>
      </div>
    </div>
  );
};
