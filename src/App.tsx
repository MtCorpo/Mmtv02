import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Users,
  MessageSquare,
  Video,
  Briefcase,
  Home,
  Bus,
  Compass,
  Globe2,
  MapPin,
  Trophy,
  Star,
  Sun,
  Sunset,
  Moon,
  Sparkles,
  Footprints,
  Zap,
  Car,
  Plane,
  Landmark,
  Map as MapIcon,
  Gamepad2,
  Camera,
  Eye,
  ShoppingBag,
} from 'lucide-react';
import { CityScene } from './components/city/CityScene';
import { CAMERA_MODES, ENGINE_ORDER, ENGINE_PRESETS } from './components/city/engineProfiles';
import { GlobeScene } from './components/globe/GlobeScene';
import { LiveWorldMap } from './components/maps/LiveWorldMap';
import { TouchJoystick } from './components/TouchJoystick';
import { OfferDetailDrawer } from './components/OfferDetailDrawer';
import { CreateListingModal } from './components/CreateListingModal';
import { PeopleDiscoveryPanel } from './components/PeopleDiscoveryPanel';
import { LiveTranslatorChat } from './components/LiveTranslatorChat';
import { MissionsDrawer } from './components/MissionsDrawer';
import { NetworkTilesDrawer } from './components/NetworkTilesDrawer';
import { AvatarMarketplaceDrawer } from './components/AvatarMarketplaceDrawer';
import { MmtPanelDrawer } from './components/MmtPanelDrawer';
import {
  getPlayerLevel,
  loadProgress,
  MISSIONS,
  saveProgress,
  type MissionDef,
} from './missions';
import {
  CITIES,
  type ActiveTab,
  type AtmosphereMode,
  type AtmosphereSnapshot,
  type CameraViewMode,
  type ChatMessage,
  type CityId,
  type CityZone,
  type CountryFilter,
  type DigitalTicket,
  type GameEngineStyle,
  type LanguageCode,
  type Listing,
  type ListingCategory,
  type LivePresenceUser,
  type PersonProfile,
  type PlayerProgress,
  type TransitTicketType,
  type TravelMode,
} from './types';
import type { WorldCapital } from './data/worldCapitals';

const COUNTRY_TABS: { id: CountryFilter; label: string; defaultCity: CityId }[] = [
  { id: 'all', label: 'Świat', defaultCity: 'olkusz' },
  { id: 'Polska', label: 'Polska', defaultCity: 'olkusz' },
  { id: 'USA', label: 'Nowy Jork', defaultCity: 'new-york' },
  { id: 'Niemcy', label: 'Niemcy', defaultCity: 'berlin' },
  { id: 'Hiszpania', label: 'Hiszpania', defaultCity: 'madrid' },
];

export default function App() {
  const hasGoogleMapsKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
  const [activeTab, setActiveTab] = useState<ActiveTab>('zlecenia');
  const [viewMode, setViewMode] = useState<'street' | 'globe' | 'gmaps'>(
    hasGoogleMapsKey ? 'gmaps' : 'street',
  );
  const [gtaMapActive, setGtaMapActive] = useState(true);
  const [countryFilter, setCountryFilter] = useState<CountryFilter>('Polska');
  const [cityId, setCityId] = useState<CityId>('olkusz');
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  // Listen for Tier 1 & Tier 2 Google Maps quota/auth failure events
  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [radiusKm, setRadiusKm] = useState(12);
  const [dockOpen, setDockOpen] = useState(true);
  const [networkOpen, setNetworkOpen] = useState(false);
  const [marketplaceOpen, setMarketplaceOpen] = useState(false);
  const [mmtOpen, setMmtOpen] = useState(false);
  const [searchTileOpen, setSearchTileOpen] = useState(false);
  const [offersTileOpen, setOffersTileOpen] = useState(false);

  const [listings, setListings] = useState<Listing[]>([]);
  const [people, setPeople] = useState<PersonProfile[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [liveUsers, setLiveUsers] = useState<LivePresenceUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInitialMode, setChatInitialMode] = useState<'chat' | 'video'>('chat');
  const [activePeer, setActivePeer] = useState<PersonProfile | null>(null);
  const [myLanguage, setMyLanguage] = useState<LanguageCode>('pl');

  const [nearbyPerson, setNearbyPerson] = useState<PersonProfile | null>(null);
  const [resetCamTick, setResetCamTick] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  // Rynek, auto-updating live graphics, travel modes, AAA game engines & missions state
  const [travelMode, setTravelMode] = useState<TravelMode>('walk');
  const [atmosphereMode, setAtmosphereMode] = useState<AtmosphereMode>('auto');
  const [engineStyle, setEngineStyle] = useState<GameEngineStyle>('gtav');
  const [cameraView, setCameraView] = useState<CameraViewMode>('tpp');
  const [witcherSense, setWitcherSense] = useState(false);
  const [atmosphereSnapshot, setAtmosphereSnapshot] = useState<AtmosphereSnapshot>({
    phaseKey: 'dusk',
    label: 'Złota godzina',
    timeLabel: '18:00',
  });
  const [currentZone, setCurrentZone] = useState<CityZone>('street');
  const [zoneTrigger, setZoneTrigger] = useState<{ zone: CityZone; seq: number } | null>(null);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [gmapsTarget, setGmapsTarget] = useState<{
    lat: number;
    lng: number;
    name: string;
    subtitle: string;
    seq: number;
  } | null>(null);
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const isMovingRef = useRef(false);

  const wsRef = useRef<WebSocket | null>(null);
  const myClientIdRef = useRef<string | null>(null);
  const touchMoveRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const acceptedIdsRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Persist player progress & auto-complete missions with rewards
  const updateProgress = useCallback(
    (updater: (prev: PlayerProgress) => PlayerProgress) => {
      setProgress((prev) => {
        const draft = updater(prev);
        let extraPts = 0;
        const newlyDone: string[] = [];
        for (const m of MISSIONS) {
          if (draft.completedMissionIds.includes(m.id)) continue;
          if (m.getValue(draft) >= m.target) {
            newlyDone.push(m.id);
            extraPts += m.rewardPts;
          }
        }
        const next: PlayerProgress =
          newlyDone.length > 0
            ? {
                ...draft,
                points: draft.points + extraPts,
                completedMissionIds: [...draft.completedMissionIds, ...newlyDone],
              }
            : draft;
        saveProgress(next);
        if (newlyDone.length > 0) {
          const firstTitle = MISSIONS.find((m) => m.id === newlyDone[0])?.title ?? 'Misja';
          window.setTimeout(() => {
            showToast(`Misja ukończona: ${firstTitle} (+${extraPts} pkt)`);
          }, 80);
        }
        return next;
      });
    },
    [showToast],
  );

  // Keyboard shortcuts 1-4 to switch Chód / Bieg / Jazda / Lot immediately
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === '1') handleChangeTravelMode('walk');
      else if (e.key === '2') handleChangeTravelMode('run');
      else if (e.key === '3') handleChangeTravelMode('drive');
      else if (e.key === '4') handleChangeTravelMode('fly');
      else if (e.key.toLowerCase() === 'v') {
        const order: CameraViewMode[] = ['tpp', 'fpp', 'topdown', 'orbit'];
        setCameraView((prev) => {
          const next = order[(order.indexOf(prev) + 1) % order.length];
          const label = CAMERA_MODES.find((c) => c.id === next)?.label ?? next;
          showToast(`Kamera: ${label}`);
          return next;
        });
      } else if (e.key.toLowerCase() === 'q') {
        setWitcherSense((s) => {
          const next = !s;
          showToast(next ? 'Zmysły aktywne — kontrakty podświetlone!' : 'Zmysły wyłączone');
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Gentle live energy / life loop: running uses a bit of stamina, strolling on the Rynek restores it
  useEffect(() => {
    const id = window.setInterval(() => {
      setProgress((prev) => {
        const delta =
          travelMode === 'run' && isMovingRef.current
            ? -2.2
            : currentZone === 'rynek'
              ? 3.2
              : 1.4;
        const nextEnergy = Math.max(25, Math.min(100, prev.energy + delta));
        if (Math.abs(nextEnergy - prev.energy) < 0.05) return prev;
        return { ...prev, energy: nextEnergy };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [travelMode, currentZone]);

  const currentCity = useMemo(
    () => CITIES.find((c) => c.id === cityId) ?? CITIES[0],
    [cityId],
  );

  // Load initial data from Express API
  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const [lRes, pRes] = await Promise.all([
          fetch('/api/listings'),
          fetch('/api/people'),
        ]);
        if (!lRes.ok || !pRes.ok) {
          throw new Error('Nie udało się pobrać danych z serwera.');
        }
        const lData = await lRes.json();
        const pData = await pRes.json();
        if (!active) return;

        const fetchedListings: Listing[] = Array.isArray(lData.listings) ? lData.listings : [];
        const fetchedPeople: PersonProfile[] = Array.isArray(pData.people) ? pData.people : [];

        setListings(fetchedListings);
        setPeople(fetchedPeople);
        if (fetchedPeople.length > 0) {
          setActivePeer((prev) => prev ?? fetchedPeople[0]);
        }

        // Preload messages for initial peer
        const initialRoom = fetchedPeople[1]?.id || fetchedPeople[0]?.id;
        if (initialRoom) {
          const mRes = await fetch(`/api/messages/${encodeURIComponent(initialRoom)}`);
          if (mRes.ok) {
            const mData = await mRes.json();
            if (active && Array.isArray(mData.messages)) {
              setMessages(mData.messages);
            }
          }
        }
      } catch (err) {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Błąd połączenia z serwerem.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  // Load messages when switching conversation peer
  useEffect(() => {
    if (!activePeer || !chatOpen) return;
    let active = true;
    fetch(`/api/messages/${encodeURIComponent(activePeer.id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.messages)) return;
        setMessages((prev) => {
          const map = new Map<string, ChatMessage>();
          for (const m of prev) map.set(m.id, m);
          for (const m of data.messages as ChatMessage[]) map.set(m.id, m);
          return Array.from(map.values()).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [activePeer?.id, chatOpen]);

  // Real-time WebSocket connection for multi-user presence, listings, and chat
  useEffect(() => {
    let closedByUnmount = false;
    let retryTimer = 0;

    const connect = () => {
      if (closedByUnmount) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data));
          if (msg.type === 'init') {
            myClientIdRef.current = msg.clientId;
            if (Array.isArray(msg.presence)) {
              setLiveUsers(msg.presence.filter((u: LivePresenceUser) => u.id !== msg.clientId));
            }
          } else if (msg.type === 'presence:update' && msg.user) {
            if (msg.user.id === myClientIdRef.current) return;
            setLiveUsers((prev) => {
              const rest = prev.filter((u) => u.id !== msg.user.id);
              return [...rest, msg.user as LivePresenceUser];
            });
          } else if (msg.type === 'presence:leave' && msg.id) {
            setLiveUsers((prev) => prev.filter((u) => u.id !== msg.id));
          } else if (msg.type === 'listing:created' && msg.listing) {
            const incoming = msg.listing as Listing;
            setListings((prev) => (prev.some((l) => l.id === incoming.id) ? prev : [incoming, ...prev]));
          } else if (msg.type === 'listing:updated' && msg.listing) {
            const updated = msg.listing as Listing;
            setListings((prev) =>
              prev.map((l) =>
                l.id === updated.id
                  ? { ...updated, acceptedByMe: acceptedIdsRef.current.has(updated.id) }
                  : l,
              ),
            );
            setSelectedListing((prev) =>
              prev && prev.id === updated.id
                ? { ...updated, acceptedByMe: acceptedIdsRef.current.has(updated.id) }
                : prev,
            );
          } else if (msg.type === 'chat:message' && msg.message) {
            const incoming = msg.message as ChatMessage;
            setMessages((prev) =>
              prev.some((m) => m.id === incoming.id)
                ? prev
                : [...prev, incoming],
            );
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        if (!closedByUnmount) {
          retryTimer = window.setTimeout(connect, 2200);
        }
      };
    };

    connect();
    return () => {
      closedByUnmount = true;
      window.clearTimeout(retryTimer);
      wsRef.current?.close();
    };
  }, []);

  // Filtered listings shown in the 3D scene & bottom carousel
  const activeCategoryFilter: ListingCategory | 'all' =
    activeTab === 'zlecenia' || activeTab === 'noclegi' || activeTab === 'komunikacja'
      ? activeTab
      : 'all';

  const visibleListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((item) => {
      if (item.cityId !== cityId) return false;
      if (activeCategoryFilter !== 'all' && item.category !== activeCategoryFilter) {
        // Show all categories on map if user searched or in explore walk mode
        if (!q && activeTab !== 'odkrywaj') return false;
      }
      if (item.distanceKm > radiusKm) return false;
      if (q) {
        const hay = `${item.title} ${item.roleTag} ${item.street} ${item.cityName} ${item.country} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, cityId, activeCategoryFilter, activeTab, radiusKm, searchQuery]);

  const cityPeople = useMemo(
    () => people.filter((p) => p.cityId === cityId),
    [people, cityId],
  );

  // Keep carousel index in bounds
  useEffect(() => {
    if (carouselIndex >= visibleListings.length) {
      setCarouselIndex(0);
    }
  }, [visibleListings.length, carouselIndex]);

  // Handlers
  const handleSelectNav = (tab: ActiveTab) => {
    if (tab === 'czaty') {
      setChatInitialMode('chat');
      setChatOpen(true);
      return;
    }
    setActiveTab(tab);
    setViewMode('street');
    setSelectedListing(null);
  };

  const handleChangeTravelMode = (next: TravelMode) => {
    setTravelMode(next);
    const labels: Record<TravelMode, string> = {
      walk: 'Tryb: Chód',
      run: 'Tryb: Bieg — szybszy spacer!',
      drive: 'Tryb: Jazda — jedziesz autem po mieście!',
      fly: 'Tryb: Lot — zbieraj gwiazdy nad dachami!',
    };
    showToast(labels[next]);
    updateProgress((p) =>
      p.usedModes.includes(next)
        ? p
        : { ...p, usedModes: [...p.usedModes, next], points: p.points + 20 },
    );
  };

  const handleGoToZone = (zone: CityZone) => {
    setViewMode('street');
    setSelectedListing(null);
    setZoneTrigger((prev) => ({ zone, seq: (prev?.seq ?? 0) + 1 }));
    if (zone === 'rynek') {
      showToast('Spacerujesz po Rynku — podejdź do fontanny lub kawiarni!');
    }
  };

  const handleZoneChange = useCallback(
    (zone: CityZone) => {
      setCurrentZone(zone);
      if (zone === 'rynek') {
        updateProgress((p) =>
          p.visitedRynek ? p : { ...p, visitedRynek: true, points: p.points + 30 },
        );
        showToast('Wszedłeś na Rynek!');
      }
    },
    [updateProgress, showToast],
  );

  const handleCollectCoin = useCallback(
    (pts: number, isSky: boolean) => {
      updateProgress((p) => ({
        ...p,
        points: p.points + pts,
        coinsCollected: p.coinsCollected + 1,
      }));
      showToast(isSky ? `Gwiazda z powietrza! +${pts} pkt` : `Złoty punkt! +${pts} pkt`);
    },
    [updateProgress, showToast],
  );

  const handleSelectEngineStyle = (next: GameEngineStyle) => {
    setEngineStyle(next);
    const preset = ENGINE_PRESETS[next];
    if (viewMode === 'street') {
      setCameraView(preset.suggestedCamera);
    }
    showToast(`Silnik: ${preset.label} — ${preset.tagline}`);
  };

  const handleCycleAtmosphere = () => {
    const order: AtmosphereMode[] = ['auto', 'day', 'dusk', 'night'];
    const next = order[(order.indexOf(atmosphereMode) + 1) % order.length];
    setAtmosphereMode(next);
    const labelMap: Record<AtmosphereMode, string> = {
      auto: 'Auto-grafika: światło i niebo zmieniają się same',
      day: 'Oświetlenie: Dzień',
      dusk: 'Oświetlenie: Złota godzina',
      night: 'Oświetlenie: Noc i latarnie',
    };
    showToast(labelMap[next]);
  };

  const handleSelectCountry = (country: CountryFilter, defaultCity: CityId) => {
    setCountryFilter(country);
    setCityId(defaultCity);
    setSelectedListing(null);
    setCarouselIndex(0);
    setCurrentZone('street');
    const cityCoords: Record<CityId, { lat: number; lng: number; name: string; sub: string }> = {
      olkusz: { lat: 50.2788, lng: 19.5608, name: 'Olkusz · Rynek', sub: 'Polska · Plac i fontanna' },
      'new-york': { lat: 40.758, lng: -73.9855, name: 'Nowy Jork', sub: 'USA · Times Square' },
      berlin: { lat: 52.5219, lng: 13.4132, name: 'Berlin', sub: 'Niemcy · Alexanderplatz' },
      madrid: { lat: 40.4203, lng: -3.7058, name: 'Madryt', sub: 'Hiszpania · Gran Vía' },
    };
    const dest = cityCoords[defaultCity];
    if (dest) {
      setGmapsTarget((prev) => ({
        lat: dest.lat,
        lng: dest.lng,
        name: dest.name,
        subtitle: dest.sub,
        seq: (prev?.seq ?? 0) + 1,
      }));
    }
    updateProgress((p) => {
      if (p.visitedCities.includes(defaultCity)) return p;
      window.setTimeout(() => {
        showToast(`Nowe miasto odkryte! +50 pkt`);
      }, 150);
      return {
        ...p,
        visitedCities: [...p.visitedCities, defaultCity],
        points: p.points + 50,
      };
    });
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'user:join', cityId: defaultCity, language: myLanguage }));
    }
  };

  const handleMissionJump = (jump: NonNullable<MissionDef['jumpTo']>) => {
    if (jump.action === 'globe') {
      setViewMode('globe');
      return;
    }
    if (jump.action === 'chat') {
      setChatInitialMode('chat');
      setChatOpen(true);
      return;
    }
    if (jump.cityId) {
      const target = CITIES.find((c) => c.id === jump.cityId);
      if (target) handleSelectCountry(target.country, target.id);
    }
    if (jump.mode) handleChangeTravelMode(jump.mode);
    if (jump.zone) handleGoToZone(jump.zone);
  };

  const handlePurchaseTicket = useCallback(
    (
      from: WorldCapital,
      to: WorldCapital,
      type: TransitTicketType,
      costPts: number,
      cashbackPts: number,
      distanceKm: number,
      durationLabel: string,
    ) => {
      const ticket: DigitalTicket = {
        id: `tk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        fromCode: from.code,
        fromName: from.capital,
        toCode: to.code,
        toName: to.capital,
        toCountry: to.country,
        type,
        costPts,
        distanceKm,
        durationLabel,
        purchasedAt: new Date().toISOString(),
        lat: to.lat,
        lng: to.lng,
      };
      updateProgress((p) => {
        const nextVisited = p.visitedCapitals.includes(to.code)
          ? p.visitedCapitals
          : [...p.visitedCapitals, to.code];
        return {
          ...p,
          points: Math.max(0, p.points - costPts) + cashbackPts,
          visitedCapitals: nextVisited,
          currentCapitalCode: to.code,
          tickets: [ticket, ...p.tickets],
        };
      });
      const modeName =
        type === 'transit'
          ? 'Bilet komunikacji'
          : type === 'rail'
            ? 'Bilet kolejowy'
            : type === 'flight'
              ? 'Bilet lotniczy'
              : 'Portal cyfrowy';
      showToast(`${modeName}: ${from.capital} → ${to.capital}${cashbackPts > 0 ? ` (+${cashbackPts} pkt bonusu!)` : ''}`);
    },
    [updateProgress, showToast],
  );

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    const low = value.trim().toLowerCase();
    if (low.includes('nowy jork') || low.includes('new york') || low.includes('times square')) {
      setCityId('new-york');
      setCountryFilter('USA');
    } else if (low.includes('olkusz')) {
      setCityId('olkusz');
      setCountryFilter('Polska');
    } else if (low.includes('berlin')) {
      setCityId('berlin');
      setCountryFilter('Niemcy');
    } else if (low.includes('madryt') || low.includes('madrid')) {
      setCityId('madrid');
      setCountryFilter('Hiszpania');
    }
  };

  const handleAcceptListing = async (listing: Listing) => {
    setAcceptingId(listing.id);
    try {
      const res = await fetch(`/api/listings/${encodeURIComponent(listing.id)}/accept`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      acceptedIdsRef.current.add(listing.id);
      const updated: Listing = { ...(data.listing as Listing), acceptedByMe: true };
      setListings((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      setSelectedListing(updated);
      updateProgress((p) => ({
        ...p,
        listingsAccepted: p.listingsAccepted + 1,
        points: p.points + 40,
      }));
      showToast(`Wysłano zgłoszenie na: ${listing.title} (+40 pkt)`);
    } catch {
      showToast('Nie udało się wysłać zgłoszenia. Spróbuj ponownie.');
    } finally {
      setAcceptingId(null);
    }
  };

  const findAuthorPeer = (listing: Listing): PersonProfile | null => {
    return (
      people.find((p) => p.id === listing.authorId) ||
      people.find((p) => p.cityId === listing.cityId) ||
      people[0] ||
      null
    );
  };

  const handleOpenChatForListing = (listing: Listing, mode: 'chat' | 'video') => {
    const peer = findAuthorPeer(listing);
    setActivePeer(peer);
    setChatInitialMode(mode);
    setSelectedListing(null);
    setChatOpen(true);
    updateProgress((p) => ({ ...p, chatsStarted: p.chatsStarted + 1 }));
  };

  const handleSendChat = (payload: {
    roomId: string;
    text: string;
    sourceLang: LanguageCode;
    targetLang: LanguageCode;
    translatedText?: string;
    isVoice?: boolean;
  }) => {
    const msgId = `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const optimistic: ChatMessage = {
      id: msgId,
      roomId: payload.roomId,
      senderId: 'me',
      senderName: 'Ty',
      text: payload.text,
      sourceLang: payload.sourceLang,
      targetLang: payload.targetLang,
      translatedText: payload.translatedText,
      timestamp: new Date().toISOString(),
      isVoice: payload.isVoice,
    };
    setMessages((prev) => [...prev, optimistic]);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'chat:send',
          ...optimistic,
        }),
      );
    }
  };

  const handlePlayerMove = useCallback(
    (pos: { x: number; z: number; heading: number }) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'user:move',
            cityId,
            x: pos.x,
            z: pos.z,
            heading: pos.heading,
          }),
        );
      }
    },
    [cityId],
  );

  const handleListingCreated = (newListing: Listing) => {
    setListings((prev) => (prev.some((l) => l.id === newListing.id) ? prev : [newListing, ...prev]));
    setCityId(newListing.cityId);
    setActiveTab(newListing.category);
    setSelectedListing(newListing);
    showToast(`Dodano ogłoszenie w mieście ${newListing.cityName}`);
  };

  const activeCarouselItem = visibleListings[carouselIndex] ?? null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-white/95 text-slate-900">
      {gmpQuotaExceeded && (
        <div className="fixed inset-x-0 top-16 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900 shadow-sm md:text-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-amber-950 underline hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {/* Top Bar Contract: exactly 3 clean zones separated by gap-8 */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-emerald-100 bg-white/95 px-4 sm:gap-8 sm:px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => {
            setActiveTab('zlecenia');
            setSelectedListing(null);
            setResetCamTick((t) => t + 1);
          }}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          GigMiasto
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-700 md:flex">
          {(
            [
              { id: 'zlecenia', label: 'Zlecenia' },
              { id: 'noclegi', label: 'Noclegi' },
              { id: 'komunikacja', label: 'Komunikacja' },
              { id: 'odkrywaj', label: 'Odkrywaj 3D' },
              { id: 'czaty', label: 'Czaty' },
            ] as const
          ).map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  isActive ? 'text-emerald-700' : 'text-slate-700 hover:text-emerald-700'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-emerald-400" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Score/Missions + primary action */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setMissionsOpen(true)}
            aria-label="Otwórz misje i punkty"
            className="flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/12 px-2.5 text-xs font-semibold text-amber-700 transition-colors hover:bg-amber-500/20 whitespace-nowrap shrink-0 sm:px-3"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">LVL {getPlayerLevel(progress.points).level}</span>
            <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-amber-700">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {progress.points}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-9 rounded-xl bg-amber-500 px-3.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0 sm:px-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            Dam pracę
          </button>
        </div>
      </header>

      {/* Mobile horizontal category strip right under header */}
      <div className="fixed inset-x-0 top-16 z-20 flex items-center gap-1 overflow-x-auto border-b border-emerald-100 bg-white/95 px-3 py-2 md:hidden">
        {(
          [
            { id: 'zlecenia', label: 'Zlecenia', icon: Briefcase },
            { id: 'noclegi', label: 'Noclegi', icon: Home },
            { id: 'komunikacja', label: 'Transport', icon: Bus },
            { id: 'odkrywaj', label: 'Odkrywaj 3D', icon: Compass },
            { id: 'czaty', label: 'Czaty', icon: MessageSquare },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              className={`flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap ${
                isActive ? 'bg-emerald-500 text-slate-950' : 'text-slate-700 hover:bg-white/95'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Full-Viewport 3D Scene (Street View, Interactive 3D Globe, OR Google Maps Live) */}
      <main className="h-full w-full pt-16">
        {viewMode === 'gmaps' ? (
          <LiveWorldMap
            selectedCityId={cityId}
            travelMode={travelMode}
            engineStyle={engineStyle}
            touchMoveRef={touchMoveRef}
            externalTarget={gmapsTarget}
            onEnterGigCity={(nextCityId) => {
              const target = CITIES.find((c) => c.id === nextCityId);
              if (target) {
                handleSelectCountry(target.country, target.id);
              }
              setViewMode('street');
            }}
            onExplorePlace={(placeName) => {
              updateProgress((p) => ({
                ...p,
                points: p.points + 25,
              }));
              showToast(`Odkrywasz na żywo: ${placeName} (+25 pkt)`);
            }}
            onCollectCoin={handleCollectCoin}
            onMovingChange={(moving) => {
              isMovingRef.current = moving;
            }}
            onEngineModeChange={setGtaMapActive}
          />
        ) : viewMode === 'globe' ? (
          <GlobeScene
            points={progress.points}
            currentCapitalCode={progress.currentCapitalCode}
            visitedCapitals={progress.visitedCapitals}
            tickets={progress.tickets}
            onPurchaseTicket={handlePurchaseTicket}
            onEnterCity={(nextCityId) => {
              const target = CITIES.find((c) => c.id === nextCityId);
              if (target) {
                handleSelectCountry(target.country, target.id);
              }
              setViewMode('street');
            }}
            onOpenGoogleLive={(cap) => {
              setGmapsTarget((prev) => ({
                lat: cap.lat,
                lng: cap.lng,
                name: `${cap.capital}, ${cap.country}`,
                subtitle: cap.region,
                seq: (prev?.seq ?? 0) + 1,
              }));
              setViewMode('gmaps');
            }}
          />
        ) : (
          <CityScene
            city={currentCity}
            listings={visibleListings}
            people={cityPeople}
            liveUsers={liveUsers}
            selectedListingId={selectedListing?.id ?? null}
            radiusKm={radiusKm}
            mode={activeTab === 'odkrywaj' ? 'walk' : 'explore'}
            travelMode={travelMode}
            atmosphereMode={atmosphereMode}
            engineStyle={engineStyle}
            cameraView={cameraView}
            witcherSense={witcherSense}
            walkToZoneTrigger={zoneTrigger}
            onSelectListing={(listing) => {
              setSelectedListing(listing);
              const idx = visibleListings.findIndex((l) => l.id === listing.id);
              if (idx >= 0) setCarouselIndex(idx);
            }}
            onSelectPerson={(person) => {
              setActivePeer(person);
              setChatInitialMode('chat');
              setChatOpen(true);
              updateProgress((p) => ({ ...p, chatsStarted: p.chatsStarted + 1 }));
            }}
            onPlayerMove={handlePlayerMove}
            onNearbyPersonChange={setNearbyPerson}
            onZoneChange={handleZoneChange}
            onCollectCoin={handleCollectCoin}
            onAtmosphereChange={setAtmosphereSnapshot}
            onMovingChange={(moving) => {
              isMovingRef.current = moving;
            }}
            touchMoveRef={touchMoveRef}
            resetCameraTrigger={resetCamTick}
          />
        )}
      </main>

      {/* Top-Center Compact Globe / Street Switcher + Country Picker */}
      <div className="pointer-events-auto fixed left-1/2 top-[116px] z-20 flex max-w-[96vw] -translate-x-1/2 flex-col items-center gap-2 md:top-[78px]">
        <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-emerald-100 bg-white/95 p-1 shadow-lg">
          {/* Street 3D vs Globe 3D vs Google Maps Live Switch */}
          <button
            type="button"
            onClick={() => {
              setSelectedListing(null);
              setViewMode('street');
            }}
            className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:px-3 ${
              viewMode === 'street'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-700 hover:bg-white/95 hover:text-emerald-700'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>Rynek 3D</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedListing(null);
              setViewMode('globe');
            }}
            className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:px-3 ${
              viewMode === 'globe'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-700 hover:bg-white/95 hover:text-emerald-700'
            }`}
          >
            <Globe2 className="h-3.5 w-3.5" />
            <span>Glob 3D</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedListing(null);
              setViewMode('gmaps');
            }}
            className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:px-3 ${
              viewMode === 'gmaps'
                ? 'bg-amber-500 text-slate-950'
                : 'border border-amber-400/40 bg-amber-500/12 text-amber-700 hover:bg-amber-500/25'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>GTA 1 Live</span>
          </button>

          <span className="h-5 w-px bg-emerald-50" aria-hidden="true" />

          {COUNTRY_TABS.map((ct) => {
            const active = countryFilter === ct.id;
            return (
              <button
                key={ct.id}
                type="button"
                onClick={() => {
                  handleSelectCountry(ct.id, ct.defaultCity);
                  if (ct.id === 'all') setViewMode('globe');
                }}
                className={`h-8 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap transition-colors sm:px-3 ${
                  active
                    ? 'bg-slate-100 text-slate-950'
                    : 'text-slate-700 hover:bg-white/95 hover:text-emerald-700'
                }`}
              >
                {ct.label}
              </button>
            );
          })}
        </div>

        {/* Engine Preset + AAA Camera Strip (GTA V / Wiedźmin / Far Cry) */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-emerald-100 bg-white/95 px-2 py-1 shadow-lg">
          <span className="hidden items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-600 sm:inline-flex">
            <Gamepad2 className="h-3 w-3 text-emerald-700" />
            Silnik:
          </span>
          {ENGINE_ORDER.map((eid) => {
            const p = ENGINE_PRESETS[eid];
            const active = engineStyle === eid;
            return (
              <button
                key={eid}
                type="button"
                onClick={() => handleSelectEngineStyle(eid)}
                title={p.tagline}
                className={`h-6 rounded-md border px-2 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? p.badgeClass
                    : 'border-emerald-100 bg-white/95 text-slate-700 hover:border-slate-500 hover:text-emerald-700'
                }`}
              >
                {p.shortLabel}
              </button>
            );
          })}

          {viewMode === 'street' && (
            <>
              <span className="mx-0.5 h-4 w-px bg-emerald-50" aria-hidden="true" />
              <Camera className="hidden h-3 w-3 text-slate-600 sm:block" />
              {CAMERA_MODES.map((cm) => {
                const active = cameraView === cm.id;
                return (
                  <button
                    key={cm.id}
                    type="button"
                    onClick={() => {
                      setCameraView(cm.id);
                      showToast(`Kamera: ${cm.hint}`);
                    }}
                    title={cm.hint}
                    className={`h-6 rounded-md px-2 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-white/95 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                    }`}
                  >
                    {cm.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setWitcherSense((s) => {
                    const next = !s;
                    showToast(next ? 'Zmysły aktywne — kontrakty podświetlone!' : 'Zmysły wyłączone');
                    return next;
                  });
                }}
                title="Zmysły Wiedźmina (klawisz Q) — podświetla kontrakty"
                className={`inline-flex h-6 items-center gap-1 rounded-md border px-2 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  witcherSense || engineStyle === 'witcher'
                    ? 'border-yellow-300 bg-yellow-500/25 text-yellow-200'
                    : 'border-emerald-100 bg-white/95 text-slate-700 hover:border-yellow-400/60'
                }`}
              >
                <Eye className="h-3 w-3" />
                <span className="hidden sm:inline">Zmysły</span>
              </button>
            </>
          )}
        </div>

        {viewMode !== 'gmaps' && (
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-700 drop-shadow">
          <span className="font-semibold text-slate-900">
            {viewMode === 'globe'
              ? 'Glob 3D — wybierz kraj'
              : `${currentCity.name} · ${currentZone === 'rynek' ? 'Rynek (plac)' : currentCity.district}`}
          </span>

          {viewMode === 'street' && (
            <>
              <button
                type="button"
                onClick={() => handleGoToZone(currentZone === 'rynek' ? 'street' : 'rynek')}
                className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                  currentZone === 'rynek'
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-700 hover:bg-amber-500/30'
                    : 'border-emerald-400/60 bg-emerald-500/20 text-emerald-800 hover:bg-emerald-500/30'
                }`}
              >
                <Landmark className="h-3.5 w-3.5" />
                <span>{currentZone === 'rynek' ? 'Wróć na ulicę' : 'Idź na Rynek'}</span>
              </button>

              {engineStyle === 'standard' && (
                <button
                  type="button"
                  onClick={handleCycleAtmosphere}
                  title="Zmień oświetlenie (Auto aktualizuje się samo)"
                  className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-emerald-100 bg-white/95 px-2.5 text-[11px] font-medium text-slate-800 hover:border-emerald-400/60 hover:text-emerald-700"
                >
                  {atmosphereMode === 'auto' ? (
                    <Sparkles className="h-3 w-3 text-emerald-700" />
                  ) : atmosphereMode === 'day' ? (
                    <Sun className="h-3 w-3 text-amber-700" />
                  ) : atmosphereMode === 'dusk' ? (
                    <Sunset className="h-3 w-3 text-orange-400" />
                  ) : (
                    <Moon className="h-3 w-3 text-indigo-300" />
                  )}
                  <span>
                    {atmosphereMode === 'auto'
                      ? `Auto · ${atmosphereSnapshot.label}`
                      : atmosphereSnapshot.label}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setResetCamTick((t) => t + 1)}
                aria-label="Resetuj kamerę"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-100 bg-white/95 text-slate-700 hover:text-emerald-700"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </>
          )}
        </div>
        )}
      </div>

      {/* Proximity greeting card whenever walking near ANY passerby in Street View */}
      {viewMode === 'street' && nearbyPerson && !selectedListing && !chatOpen && (
        <div className="fixed left-1/2 top-[248px] z-20 flex max-w-[94vw] -translate-x-1/2 items-center gap-3 rounded-xl border border-emerald-400/70 bg-white/95 px-3.5 py-2.5 shadow-xl md:top-[252px]">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-slate-900"
            style={{ backgroundColor: nearbyPerson.shirtColor }}
          >
            {nearbyPerson.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-slate-900">{nearbyPerson.name}</div>
            <div className="truncate text-[11px] text-slate-700">
              {nearbyPerson.role} · {nearbyPerson.language.toUpperCase()}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setActivePeer(nearbyPerson);
              setChatInitialMode('chat');
              setChatOpen(true);
            }}
            className="ml-1 flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500 px-3 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Rozmawiaj</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActivePeer(nearbyPerson);
              setChatInitialMode('video');
              setChatOpen(true);
            }}
            aria-label="Rozmowa wideo"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-100 bg-white/95 text-amber-400 hover:border-amber-400/60"
          >
            <Video className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Always-available Smartphone Finger-Touch Joystick in Street View & GTA 1 World Map */}
      {(viewMode === 'street' || (viewMode === 'gmaps' && gtaMapActive)) &&
        !selectedListing &&
        !chatOpen &&
        !createOpen &&
        !peopleOpen &&
        !missionsOpen && (
          <div
            className={`fixed left-3 z-30 transition-all duration-150 md:left-6 ${
              viewMode === 'gmaps'
                ? 'bottom-[74px] md:bottom-[76px]'
                : dockOpen
                  ? 'bottom-[218px] md:bottom-8'
                  : 'bottom-16 md:bottom-8'
            }`}
          >
            <TouchJoystick
              onMove={(vec) => {
                touchMoveRef.current = vec;
              }}
            />
          </div>
        )}

      {/* Mobility Mode Switcher (Chód / Bieg / Jazda / Lot) + Live Energy Meter */}
      {(viewMode === 'street' || (viewMode === 'gmaps' && gtaMapActive)) &&
        !selectedListing &&
        !chatOpen &&
        !createOpen &&
        !peopleOpen &&
        !missionsOpen && (
          <div
            className={`fixed right-3 z-30 flex flex-col items-end gap-1.5 transition-all duration-150 md:right-6 ${
              viewMode === 'gmaps'
                ? 'bottom-[74px] md:bottom-[76px]'
                : dockOpen
                  ? 'bottom-[226px] md:bottom-8'
                  : 'bottom-16 md:bottom-8'
            }`}
          >
            <div className="flex flex-col gap-1 rounded-2xl border border-emerald-100 bg-white/95 p-1.5 shadow-xl">
            {(
              [
                { id: 'walk', label: 'Chód', icon: Footprints },
                { id: 'run', label: 'Bieg', icon: Zap },
                { id: 'drive', label: 'Jazda', icon: Car },
                { id: 'fly', label: 'Lot', icon: Plane },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = travelMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleChangeTravelMode(m.id)}
                  className={`flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-colors ${
                    active
                      ? m.id === 'fly'
                        ? 'bg-emerald-500 text-slate-950'
                        : m.id === 'drive'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-100 text-slate-950'
                      : 'text-slate-700 hover:bg-white/95 hover:text-emerald-700'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-emerald-100 bg-white/95 px-2 py-1 text-[10px] font-medium text-emerald-300">
            <Zap className="h-3 w-3 fill-emerald-400 text-emerald-400" />
            <span className="font-mono tabular-nums">{Math.round(progress.energy)}%</span>
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion, hidden in Globe mode) */}
      {viewMode === 'street' && !selectedListing && (
        <div className="fixed bottom-4 left-1/2 z-20 flex w-[min(920px,94vw)] -translate-x-1/2 flex-col items-center">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="mb-1.5 flex h-7 items-center gap-1.5 rounded-t-xl border border-b-0 border-emerald-100 bg-white/95 px-3.5 text-[11px] font-medium text-slate-700 transition-colors hover:text-emerald-700"
          >
            {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            <span>{dockOpen ? 'Ukryj panel' : 'Pokaż oferty i filtry'}</span>
          </button>

          {dockOpen && (
            <div className="w-full rounded-2xl border border-emerald-100 bg-white/95 p-3.5 shadow-2xl sm:p-4">
              {/* Chowane kafelki: wyszukiwarka / oferty / sieć 50 hubów, 150 lokali, 192 stolice */}
              <div className="mb-3 grid grid-cols-5 gap-2">
                <button type="button" onClick={() => setSearchTileOpen((v) => !v)}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-100 bg-white/95 px-2 text-xs font-semibold text-slate-900 hover:border-emerald-400/70">
                  <Search className="h-4 w-4 text-emerald-700" /><span>Wyszukiwarka</span>
                  {searchTileOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
                <button type="button" onClick={() => setOffersTileOpen((v) => !v)}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-100 bg-white/95 px-2 text-xs font-semibold text-slate-900 hover:border-emerald-400/70">
                  <Briefcase className="h-4 w-4 text-emerald-700" /><span>Oferty</span>
                  {offersTileOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
                <button type="button" onClick={() => setNetworkOpen(true)}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-100 bg-white/95 px-2 text-xs font-semibold text-slate-900 hover:border-emerald-400/70">
                  <Globe2 className="h-4 w-4 text-emerald-700" /><span>50 hubów · 192</span>
                </button>
                <button type="button" onClick={() => setMarketplaceOpen(true)}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-100 bg-white/95 px-2 text-xs font-semibold text-slate-900 hover:border-emerald-400/70">
                  <ShoppingBag className="h-4 w-4 text-amber-400" /><span>Marketplace</span>
                </button>
                <button type="button" onClick={() => setMmtOpen(true)}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-2 text-xs font-bold text-emerald-900 hover:border-emerald-500">
                  <span>MMT Partner</span>
                </button>
              </div>
              {/* Row 1: Search bar + Radius slider + Quick People/Szukam button */}
              {searchTileOpen && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder="Wpisz miasto, ulicę, kraj..."
                    className="h-10 w-full rounded-xl border border-emerald-100 bg-white/95 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-3 sm:w-52">
                  <input
                    type="range"
                    min={1}
                    max={50}
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(Number(e.target.value))}
                    aria-label="Promień wyszukiwania w kilometrach"
                    className="radius-slider flex-1"
                  />
                  <span className="w-14 text-right font-mono text-xs font-medium text-amber-400 tabular-nums">
                    {radiusKm} km
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setPeopleOpen(true)}
                  className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-white/95 px-4 text-xs font-semibold text-slate-900 transition-colors hover:border-emerald-400/70"
                >
                  <Users className="h-4 w-4 text-emerald-700" />
                  <span className="whitespace-nowrap">Szukam / Ludzie</span>
                </button>
              </div>
              )}

              {/* Row 2: Offers Carousel matching video */}
              {offersTileOpen && (
              <div className="mt-3 border-t border-emerald-100 pt-3">
                <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-slate-600">
                  <span>Ogłoszenia i oferty pracy · {currentCity.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums text-slate-700">
                      {visibleListings.length > 0 ? `${carouselIndex + 1}/${visibleListings.length}` : '0/0'}
                    </span>
                    <button
                      type="button"
                      disabled={visibleListings.length <= 1}
                      onClick={() =>
                        setCarouselIndex((i) => (i - 1 + visibleListings.length) % visibleListings.length)
                      }
                      aria-label="Poprzednie ogłoszenie"
                      className="flex h-6 w-6 items-center justify-center rounded-md border border-emerald-100 text-slate-700 hover:bg-white/95 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={visibleListings.length <= 1}
                      onClick={() => setCarouselIndex((i) => (i + 1) % visibleListings.length)}
                      aria-label="Następne ogłoszenie"
                      className="flex h-6 w-6 items-center justify-center rounded-md border border-emerald-100 text-slate-700 hover:bg-white/95 disabled:opacity-40"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {loading ? (
                  <p className="py-2 text-xs text-slate-600">Ładowanie ogłoszeń w mieście...</p>
                ) : loadError ? (
                  <p className="py-2 text-xs text-rose-300">{loadError}</p>
                ) : activeCarouselItem ? (
                  <button
                    type="button"
                    onClick={() => setSelectedListing(activeCarouselItem)}
                    className="flex w-full items-center justify-between gap-4 rounded-xl border border-emerald-100 bg-white/95 px-3.5 py-2.5 text-left transition-colors hover:border-emerald-400/70"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700">
                        {activeCarouselItem.category === 'zlecenia' ? (
                          <Briefcase className="h-4 w-4" />
                        ) : activeCarouselItem.category === 'noclegi' ? (
                          <Home className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <Bus className="h-4 w-4 text-amber-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-slate-900">
                          {activeCarouselItem.title}
                        </div>
                        <div className="truncate text-xs text-slate-600">
                          {activeCarouselItem.cityName} · do {activeCarouselItem.distanceKm.toFixed(1)} km ·{' '}
                          {activeCarouselItem.durationLabel}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-sm font-semibold text-amber-400 tabular-nums">
                        {activeCarouselItem.price} {activeCarouselItem.currency}
                      </div>
                      <div className="text-[11px] text-emerald-700">Zobacz</div>
                    </div>
                  </button>
                ) : (
                  <div className="flex items-center justify-between py-2 text-xs text-slate-600">
                    <span>Brak ogłoszeń w tym promieniu ({radiusKm} km).</span>
                    <button
                      type="button"
                      onClick={() => {
                        setRadiusKm(50);
                        setSearchQuery('');
                      }}
                      className="font-medium text-emerald-700 hover:underline"
                    >
                      Rozszerz zasięg
                    </button>
                  </div>
                )}
              </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modals & Drawers */}
      <OfferDetailDrawer
        listing={selectedListing}
        accepting={acceptingId === selectedListing?.id}
        onClose={() => setSelectedListing(null)}
        onAccept={handleAcceptListing}
        onOpenChat={(l) => handleOpenChatForListing(l, 'chat')}
        onOpenVideo={(l) => handleOpenChatForListing(l, 'video')}
      />

      <CreateListingModal
        open={createOpen}
        defaultCityId={cityId}
        defaultCategory={activeCategoryFilter === 'all' ? 'zlecenia' : activeCategoryFilter}
        onClose={() => setCreateOpen(false)}
        onCreated={handleListingCreated}
      />

      <PeopleDiscoveryPanel
        open={peopleOpen}
        people={people}
        onClose={() => setPeopleOpen(false)}
        onMessagePerson={(person) => {
          setPeopleOpen(false);
          setActivePeer(person);
          setChatInitialMode('chat');
          setChatOpen(true);
        }}
        onVideoPerson={(person) => {
          setPeopleOpen(false);
          setActivePeer(person);
          setChatInitialMode('video');
          setChatOpen(true);
        }}
      />

      <LiveTranslatorChat
        open={chatOpen}
        initialMode={chatInitialMode}
        people={people}
        activePerson={activePeer}
        messages={messages}
        myLanguage={myLanguage}
        onChangeMyLanguage={setMyLanguage}
        onSelectPerson={(p) => setActivePeer(p)}
        onSendMessage={handleSendChat}
        onClose={() => setChatOpen(false)}
      />

      <MissionsDrawer
        open={missionsOpen}
        currentCityId={cityId}
        progress={progress}
        onClose={() => setMissionsOpen(false)}
        onTravelCity={(targetCityId) => {
          const target = CITIES.find((c) => c.id === targetCityId);
          if (target) {
            handleSelectCountry(target.country, target.id);
            setViewMode('street');
          }
        }}
        onJump={handleMissionJump}
        onOpenGlobe={() => setViewMode('globe')}
      />

      <NetworkTilesDrawer open={networkOpen} onClose={() => setNetworkOpen(false)} />
      <AvatarMarketplaceDrawer open={marketplaceOpen} onClose={() => setMarketplaceOpen(false)} />
      <MmtPanelDrawer open={mmtOpen} onClose={() => setMmtOpen(false)} />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed right-4 top-20 z-50 rounded-xl border border-emerald-500/50 bg-white/95 px-4 py-2.5 text-xs font-medium text-emerald-800 shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
