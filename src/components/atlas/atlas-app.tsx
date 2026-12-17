"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  ChevronDown,
  Clock,
  Crosshair,
  Globe2,
  Heart,
  Image as ImageIcon,
  MapPin,
  Navigation,
  Search,
  Send,
  Sparkles,
  Star,
  Users,
  X,
} from "lucide-react";
import { useApi } from "@/lib/client";
import {
  CATEGORY_ICON,
  CATEGORY_LABEL,
  EVENTS,
  FALLBACK_FRIENDS,
  FOLLOWED_ARTISTS,
  PLACES,
  PUNE,
  ago,
  distanceKm,
  eventWhen,
  fmtKm,
  friendsAt,
  placeById,
  placeFriends,
  recommend,
  type AtlasEvent,
  type Checkin,
  type Friend,
  type Place,
} from "@/lib/atlas-data";
import type { UserLite } from "@/lib/types";
import { useApp } from "../app-context";
import type { MapMarker } from "./atlas-map";

const AtlasMap = dynamic(() => import("./atlas-map"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 animate-pulse bg-[#14141f]" />,
});

type View = "map" | "foryou" | "events" | "memories" | "friends";
type Filter = "all" | "friends" | "places" | "concerts" | "events" | "saved";

const DAY = 86_400_000;
const btnPrimary = "rounded-full bg-gradient-to-r from-[#7c3aed] to-[#4f46e5] px-4 py-2 text-[13px] font-semibold text-white hover:brightness-110";
const card = "rounded-2xl border border-black/10 bg-white shadow-sm";

function usePersisted<T>(key: string, init: () => T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(`atlas:${key}`);
      if (raw) return JSON.parse(raw) as T;
    } catch {}
    return init();
  });
  useEffect(() => {
    try {
      localStorage.setItem(`atlas:${key}`, JSON.stringify(value));
    } catch {}
  }, [key, value]);
  return [value, setValue] as const;
}

function Photo({ src, className = "" }: { src?: string | null; className?: string }) {
  const [bad, setBad] = useState(false);
  return (
    <div className={`overflow-hidden bg-gradient-to-br from-[#e4dcfb] to-[#d3e3fb] ${className}`}>
      {src && !bad && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" onError={() => setBad(true)} className="h-full w-full object-cover" draggable={false} />
      )}
    </div>
  );
}

function Faces({ people, size = 24, max = 4 }: { people: { avatar: string | null; name: string }[]; size?: number; max?: number }) {
  return (
    <span className="flex items-center">
      {people.slice(0, max).map((p, i) => (
        <Photo key={i} src={p.avatar} className="rounded-full border-2 border-white/80 bg-white" />
      )).map((el, i) => (
        <span key={i} className="-ml-2 first:ml-0" style={{ width: size, height: size }}>
          {el}
        </span>
      ))}
      {people.length > max && <span className="ml-1.5 text-[11px] opacity-60">+{people.length - max}</span>}
    </span>
  );
}

function Chip({ active, onClick, children, light }: { active?: boolean; onClick: () => void; children: ReactNode; light?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-[13px] font-medium transition ${
        active
          ? "border-transparent bg-[#7c3aed] text-white shadow"
          : light
            ? "border-black/10 bg-white text-[#14142b] shadow hover:bg-[#f1f0f5]"
            : "border-black/10 bg-[#f1f0f7] text-[#14142b]/80 hover:bg-[#e6e4f0]"
      }`}
    >
      {children}
    </button>
  );
}

export default function AtlasApp() {
  const { me, toast } = useApp();
  const { data: following } = useApi<{ users: UserLite[] }>(`/api/users/${me.username}/following`);
  const [now] = useState(() => Date.now());

  const friends: Friend[] = useMemo(() => {
    const real = following?.users ?? [];
    return placeFriends(real.length ? real : FALLBACK_FRIENDS);
  }, [following]);

  const [view, setView] = useState<View>("map");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>("blue-tokai");
  const [panelTab, setPanelTab] = useState<"posts" | "friends" | "about">("posts");
  const [user, setUser] = useState({ lat: PUNE.lat, lng: PUNE.lng });
  const [fly, setFly] = useState<{ lat: number; lng: number; zoom?: number; nonce: number } | null>(null);
  const [legend, setLegend] = useState(true);
  const [radar, setRadar] = useState(true);
  const [cityMenu, setCityMenu] = useState(false);
  const [eventTab, setEventTab] = useState<"all" | "concert" | "event" | "going">("all");
  const [flexFor, setFlexFor] = useState<string | "here" | null>(null);

  const [saved, setSaved] = usePersisted<string[]>("saved", () => ["kopa"]);
  const [going, setGoing] = usePersisted<string[]>("interested", () => []);
  const [checkins, setCheckins] = usePersisted<Checkin[]>("checkins", () => {
    const p = placeById("pashan-lake")!;
    return [{ id: "seed", name: p.name, lat: p.lat, lng: p.lng, placeId: p.id, caption: "Golden hour here never gets old.", audience: "friends", live: false, at: Date.now() - DAY, photo: p.photo }];
  });
  const savedSet = useMemo(() => new Set(saved), [saved]);
  const goingSet = useMemo(() => new Set(going), [going]);
  const toggle = (list: string[], set: (v: string[]) => void, id: string) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const ranked = useMemo(() => recommend(friends, user, savedSet), [friends, user, savedSet]);
  const place = selected ? placeById(selected) : undefined;
  const event = selected ? EVENTS.find((e) => e.id === selected) : undefined;

  const flyTo = (lat: number, lng: number, zoom?: number) => setFly((f) => ({ lat, lng, zoom, nonce: (f?.nonce ?? 0) + 1 }));
  const openOnMap = (id: string) => {
    const p = placeById(id);
    const e = EVENTS.find((x) => x.id === id);
    const t = p ?? e;
    if (!t) return;
    setView("map");
    setSelected(id);
    setPanelTab("posts");
    flyTo(t.lat, t.lng, 15);
  };

  const share = async (title: string, lat: number, lng: number) => {
    const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    try {
      if (navigator.share) await navigator.share({ title, text: `Join me at ${title}`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Map link copied. Send it to your friends!");
      }
    } catch {}
  };

  const locate = () => {
    if (!navigator.geolocation) return toast("Location isn't available on this device.");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const u = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUser(u);
        flyTo(u.lat, u.lng, 14);
      },
      () => {
        setUser({ lat: PUNE.lat, lng: PUNE.lng });
        flyTo(PUNE.lat, PUNE.lng, 12);
        toast("Couldn't get your location, showing central Pune.");
      },
      { timeout: 8000 },
    );
  };

  const q = query.trim().toLowerCase();
  const match = (s: string) => !q || s.toLowerCase().includes(q);

  const markers: MapMarker[] = useMemo(() => {
    const out: MapMarker[] = [];
    const showAll = filter === "all";
    if (showAll || filter === "friends") {
      friends.forEach((f, i) => {
        const pl = placeById(f.placeId)!;
        if (!match(f.name) && !match(pl.name)) return;
        out.push({ id: `f:${f.id}`, kind: "friend", lat: f.lat, lng: f.lng, img: f.avatar ?? undefined, title: i === 0 ? `${f.name} is at ${pl.name}` : f.name, sub: `${pl.area} · ${ago(f.agoMinutes * 60000)}`, bubble: i === 0 && showAll });
      });
    }
    if (showAll || filter === "places" || filter === "saved") {
      for (const p of PLACES) {
        const isSaved = savedSet.has(p.id);
        if (filter === "saved" && !isSaved) continue;
        if (!match(p.name) && !match(p.area)) continue;
        out.push({ id: p.id, kind: isSaved ? "fav" : "place", badge: isSaved ? "★" : CATEGORY_ICON[p.category], lat: p.lat, lng: p.lng, img: p.photo, title: p.name, sub: `${CATEGORY_LABEL[p.category]} · ${p.area}` });
      }
    }
    if (showAll || filter === "concerts" || filter === "events" || filter === "saved") {
      for (const e of EVENTS) {
        if (filter === "concerts" && e.kind !== "concert") continue;
        if (filter === "events" && e.kind !== "event") continue;
        if (filter === "saved" && !goingSet.has(e.id)) continue;
        if (!match(e.title) && !match(e.venue)) continue;
        out.push({ id: e.id, kind: e.kind, lat: e.lat, lng: e.lng, img: e.photo, title: e.title, sub: eventWhen(e, now) });
      }
    }
    if (showAll || filter === "friends") {
      checkins.forEach((c, i) => {
        out.push({ id: `c:${c.id}`, kind: "post", lat: c.lat, lng: c.lng, img: c.photo, title: "You posted here", sub: ago(now - c.at), bubble: i === 0 && showAll });
      });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, q, friends, savedSet, goingSet, checkins, now]);

  const onSelect = (id: string) => {
    if (id.startsWith("f:")) {
      const f = friends.find((x) => `f:${x.id}` === id);
      if (f) openOnMap(f.placeId);
    } else if (id.startsWith("c:")) {
      const c = checkins.find((x) => `c:${x.id}` === id);
      if (c?.placeId) openOnMap(c.placeId);
    } else {
      setSelected(id);
      setPanelTab("posts");
    }
  };

  const submitSearch = () => {
    const p = PLACES.find((x) => match(x.name) || match(x.area));
    const e = EVENTS.find((x) => match(x.title));
    if (q && (p || e)) openOnMap((p ?? e)!.id);
  };

  const upcoming = [...EVENTS].sort((a, b) => a.startInDays - b.startInDays);
  const myArtistShow = EVENTS.find((e) => e.kind === "concert" && e.artist && FOLLOWED_ARTISTS.includes(e.artist)) ?? EVENTS[0];

  const placeCard = (s: { place: Place; km: number; friends: Friend[]; reason: string; match: number }, big = false) => (
    <div key={s.place.id} className={`${card} group overflow-hidden text-left`}>
      <button onClick={() => openOnMap(s.place.id)} className="block w-full text-left">
        <div className="relative">
          <Photo src={s.place.photo} className={big ? "h-44 w-full" : "h-24 w-full"} />
          {big && <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-[#e9d5ff] backdrop-blur">{s.match}% match</span>}
        </div>
        <div className="p-3">
          <div className="truncate text-[15px] font-semibold">{s.place.name}</div>
          <div className="mt-0.5 flex items-center gap-1 text-[12px] text-amber-600">
            <Sparkles size={12} /> <span className="truncate">{s.reason}</span>
          </div>
          <div className="mt-1.5 flex items-center gap-1 text-[12px] text-[#14142b]/50">
            <MapPin size={12} className="text-[#7c3aed]" /> {fmtKm(s.km)} · {s.place.area}
          </div>
        </div>
      </button>
      {big && (
        <div className="flex items-center justify-between border-t border-black/10 px-3 py-2">
          <Faces people={s.friends} size={22} max={3} />
          <button onClick={() => (toggle(saved, setSaved, s.place.id), toast(savedSet.has(s.place.id) ? "Removed from saved" : "Saved to your Atlas"))} className="text-[#14142b]/70 hover:text-[#14142b]" aria-label="Save">
            {savedSet.has(s.place.id) ? <BookmarkCheck size={18} className="text-[#7c3aed]" /> : <Bookmark size={18} />}
          </button>
        </div>
      )}
    </div>
  );

  const eventCard = (e: AtlasEvent) => (
    <div key={e.id} className={`${card} flex gap-4 overflow-hidden p-3`}>
      <button onClick={() => openOnMap(e.id)} className="shrink-0">
        <Photo src={e.photo} className="h-28 w-28 rounded-xl" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[#7c3aed]">{e.kind === "concert" ? "Concert" : "Event"}</div>
        <div className="truncate text-[16px] font-semibold">{e.title}</div>
        <div className="mt-0.5 text-[12px] text-[#14142b]/60">{eventWhen(e, now)}</div>
        <div className="truncate text-[12px] text-[#14142b]/60">{e.venue}</div>
        <div className="mt-2 flex items-center gap-2">
          <button onClick={() => (toggle(going, setGoing, e.id), toast(goingSet.has(e.id) ? "Removed from your plans" : "Marked as interested. Your friends can see this."))} className={goingSet.has(e.id) ? "rounded-full bg-black/5 px-3.5 py-1.5 text-[12px] font-semibold" : btnPrimary + " !px-3.5 !py-1.5 !text-[12px]"}>
            {goingSet.has(e.id) ? "Interested ✓" : "Interested"}
          </button>
          <span className="text-[12px] text-[#14142b]/50">{e.friendsInterested + (goingSet.has(e.id) ? 1 : 0)} friends interested</span>
        </div>
      </div>
    </div>
  );

  // ---------- detail panel (place or event) ----------
  const detail = (() => {
    if (place) {
      const fr = friendsAt(place, friends);
      const km = distanceKm(user, place);
      return (
        <aside className={`${card} flex flex-col overflow-hidden`}>
          <div className="relative">
            <Photo src={place.photo} className="h-44 w-full" />
            <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-[#7c3aed] px-2.5 py-1 text-[11px] font-semibold text-white">
              <Star size={11} /> {savedSet.has(place.id) ? "Favourite place" : CATEGORY_LABEL[place.category]}
            </span>
            <button onClick={() => setSelected(null)} aria-label="Close" className="absolute right-3 top-3 rounded-full bg-black/60 p-1.5 text-white backdrop-blur">
              <X size={16} />
            </button>
          </div>
          <div className="space-y-3 p-4">
            <div>
              <h2 className="text-[20px] font-bold leading-6">{place.name}</h2>
              <div className="mt-1 text-[13px] text-[#14142b]/70">
                <span className="text-amber-600">★</span> {place.rating} ({place.reviews} reviews) · {CATEGORY_LABEL[place.category]}
              </div>
              <div className="text-[13px] text-[#14142b]/60">
                <MapPin size={13} className="mr-1 inline text-[#7c3aed]" />
                {place.area}, {PUNE.name} · {fmtKm(km)} away
              </div>
            </div>
            <div className="flex items-center gap-2 border-t border-black/10 pt-3 text-[13px]">
              <Faces people={fr} size={26} max={3} />
              <span>{fr.length ? `${fr.length} friend${fr.length > 1 ? "s" : ""} ${fr.length > 1 ? "have" : "has"} been here` : "None of your friends yet. Be the first!"}</span>
            </div>
            <p className="text-[13px] text-[#14142b]/80">{place.blurb}</p>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => (toggle(saved, setSaved, place.id), toast(savedSet.has(place.id) ? "Removed from saved" : "Saved to your Atlas"))} className={savedSet.has(place.id) ? "flex items-center gap-1.5 rounded-full bg-[#7c3aed]/30 px-4 py-2 text-[13px] font-semibold text-[#6d28d9]" : "flex items-center gap-1.5 rounded-full bg-black/5 px-4 py-2 text-[13px] font-semibold"}>
                {savedSet.has(place.id) ? <BookmarkCheck size={15} /> : <Bookmark size={15} />} {savedSet.has(place.id) ? "Saved" : "Save"}
              </button>
              <button onClick={() => setFlexFor(place.id)} className={btnPrimary + " flex items-center gap-1.5"}>
                <Sparkles size={15} /> Check in &amp; flex
              </button>
              <button onClick={() => share(place.name, place.lat, place.lng)} aria-label="Share location" className="rounded-full bg-black/5 p-2.5">
                <Send size={15} />
              </button>
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`} target="_blank" rel="noreferrer" aria-label="Directions" className="rounded-full bg-black/5 p-2.5">
                <Navigation size={15} />
              </a>
            </div>
            <div className="flex border-b border-black/10 text-[13px]">
              {(["posts", "friends", "about"] as const).map((t) => (
                <button key={t} onClick={() => setPanelTab(t)} className={`flex-1 pb-2 font-medium capitalize ${panelTab === t ? "border-b-2 border-[#7c3aed] text-[#14142b]" : "text-[#14142b]/50"}`}>
                  {t}
                </button>
              ))}
            </div>
            {panelTab === "posts" && (
              <div className="grid grid-cols-3 gap-1.5">
                {place.gallery.map((g, i) => (
                  <Photo key={i} src={g} className="aspect-square rounded-lg" />
                ))}
              </div>
            )}
            {panelTab === "friends" && (
              <ul className="space-y-2">
                {fr.length === 0 && <li className="text-[13px] text-[#14142b]/50">No friends have checked in here yet.</li>}
                {fr.map((f) => (
                  <li key={f.id} className="flex items-center gap-2 text-[13px]">
                    <Photo src={f.avatar} className="h-7 w-7 rounded-full" /> {f.name}
                    <span className="ml-auto text-[#14142b]/40">visited recently</span>
                  </li>
                ))}
              </ul>
            )}
            {panelTab === "about" && (
              <dl className="space-y-1.5 text-[13px] text-[#14142b]/70">
                <div>Vibe: {place.vibe}</div>
                <div>Type: {CATEGORY_LABEL[place.category]}</div>
                <div>Area: {place.area}</div>
              </dl>
            )}
          </div>
        </aside>
      );
    }
    if (event) {
      return (
        <aside className={`${card} overflow-hidden`}>
          <div className="relative">
            <Photo src={event.photo} className="h-44 w-full" />
            <span className="absolute left-3 top-3 rounded-full bg-[#7c3aed] px-2.5 py-1 text-[11px] font-semibold text-white">{event.kind === "concert" ? "♪ Concert" : "📅 Event"}</span>
            <button onClick={() => setSelected(null)} aria-label="Close" className="absolute right-3 top-3 rounded-full bg-black/60 p-1.5 text-white backdrop-blur">
              <X size={16} />
            </button>
          </div>
          <div className="space-y-3 p-4">
            <h2 className="text-[20px] font-bold leading-6">{event.title}</h2>
            <div className="space-y-1 text-[13px] text-[#14142b]/70">
              <div><Clock size={13} className="mr-1.5 inline text-[#7c3aed]" />{eventWhen(event, now)}</div>
              <div><MapPin size={13} className="mr-1.5 inline text-[#7c3aed]" />{event.venue} · {fmtKm(distanceKm(user, event))} away</div>
              <div><Users size={13} className="mr-1.5 inline text-[#7c3aed]" />{event.friendsInterested + (goingSet.has(event.id) ? 1 : 0)} friends interested</div>
            </div>
            <p className="text-[13px] text-[#14142b]/80">{event.blurb}</p>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => (toggle(going, setGoing, event.id), toast(goingSet.has(event.id) ? "Removed from your plans" : "Marked as interested. Your friends can see this."))} className={goingSet.has(event.id) ? "rounded-full bg-black/5 px-4 py-2 text-[13px] font-semibold" : btnPrimary}>
                {goingSet.has(event.id) ? "Interested ✓" : "Interested"}
              </button>
              <button onClick={() => share(event.title, event.lat, event.lng)} className="flex items-center gap-1.5 rounded-full bg-black/5 px-4 py-2 text-[13px] font-semibold">
                <Send size={15} /> Invite friends
              </button>
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${event.lat},${event.lng}`} target="_blank" rel="noreferrer" aria-label="Directions" className="rounded-full bg-black/5 p-2.5">
                <Navigation size={15} />
              </a>
            </div>
          </div>
        </aside>
      );
    }
    return null;
  })();

  const tabs: { id: View; label: string; icon: ReactNode }[] = [
    { id: "map", label: "Explore Map", icon: <Globe2 size={17} /> },
    { id: "foryou", label: "For You", icon: <Sparkles size={17} /> },
    { id: "events", label: "Events", icon: <CalendarDays size={17} /> },
    { id: "memories", label: "Memories", icon: <ImageIcon size={17} /> },
    { id: "friends", label: "Friends", icon: <Users size={17} /> },
  ];

  const filters: { id: Filter; label: string; icon?: ReactNode }[] = [
    { id: "all", label: "All" },
    { id: "friends", label: "Friends", icon: <Users size={14} /> },
    { id: "places", label: "Places", icon: <MapPin size={14} /> },
    { id: "concerts", label: "Concerts", icon: <span>♪</span> },
    { id: "events", label: "Events", icon: <CalendarDays size={14} /> },
    { id: "saved", label: "Saved", icon: <Bookmark size={14} /> },
  ];

  return (
    <div className="min-h-screen bg-[#f4f3fa] pb-28 text-[#14142b] md:pb-10">
      <div className="mx-auto max-w-[1500px] space-y-4 p-4 md:p-6">
        {/* header */}
        <header className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#8b5cf6] to-[#4338ca] shadow-[0_0_24px_rgba(124,58,237,0.5)]">
              <Globe2 size={26} />
            </span>
            <div>
              <h1 className="text-[26px] font-extrabold leading-7 tracking-wide">ATLAS</h1>
              <p className="text-[12px] text-[#14142b]/60">Your world. Your people. Your next experience.</p>
            </div>
          </div>
          <form onSubmit={(e) => (e.preventDefault(), submitSearch())} className="order-3 flex min-w-[240px] flex-1 items-center gap-3 rounded-full border border-black/10 bg-white px-5 py-3 md:order-none md:max-w-[560px] md:mx-auto">
            <Search size={18} className="text-[#14142b]/60" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search cities, places, friends..." className="w-full bg-transparent text-[14px] outline-none placeholder:text-[#14142b]/40" />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear">
                <X size={16} />
              </button>
            )}
          </form>
          <div className="relative ml-auto">
            <button onClick={() => setCityMenu((v) => !v)} className="flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2.5 text-[14px] font-medium">
              <MapPin size={16} className="text-[#7c3aed]" /> {PUNE.name} <ChevronDown size={14} />
            </button>
            {cityMenu && (
              <div className="absolute right-0 z-30 mt-2 w-44 rounded-xl border border-black/10 bg-[#f1f0f7] p-1.5 text-[13px] shadow-xl">
                <div className="rounded-lg bg-black/5 px-3 py-2">Pune ✓</div>
                {["Mumbai", "Bengaluru", "Delhi"].map((c) => (
                  <button key={c} onClick={() => (setCityMenu(false), toast(`Atlas is coming to ${c} soon.`))} className="block w-full rounded-lg px-3 py-2 text-left text-[#14142b]/50 hover:bg-black/5">
                    {c} · soon
                  </button>
                ))}
              </div>
            )}
          </div>
        </header>

        {/* view tabs */}
        <nav className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setView(t.id)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-semibold transition ${
                view === t.id ? "bg-gradient-to-r from-[#7c3aed] to-[#4f46e5] text-white shadow-[0_0_18px_rgba(124,58,237,0.35)]" : "border border-black/10 bg-white text-[#14142b]/80 hover:bg-[#f1f0f7]"
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </nav>

        {/* ---------------- MAP VIEW ---------------- */}
        {view === "map" && (
          <>
            <div className={`grid gap-4 ${detail ? "xl:grid-cols-[1fr_380px]" : ""}`}>
              <section className="relative isolate h-[520px] overflow-hidden rounded-2xl border border-black/10 xl:h-[560px]">
                <AtlasMap markers={markers} selectedId={selected} onSelect={onSelect} user={user} fly={fly} />
                <div className="pointer-events-none absolute inset-x-0 top-0 z-[500] flex gap-2 overflow-x-auto p-3.5 pl-[68px]">
                  {filters.map((f) => (
                    <span key={f.id} className="pointer-events-auto">
                      <Chip light active={filter === f.id} onClick={() => setFilter(f.id)}>
                        {f.icon} {f.label}
                      </Chip>
                    </span>
                  ))}
                </div>
                <button onClick={locate} aria-label="My location" className="absolute left-3.5 top-[116px] z-[500] flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border border-black/10 bg-white text-[#14142b] shadow">
                  <Crosshair size={18} />
                </button>
                {legend && (
                  <div className="absolute right-3.5 top-16 z-[500] w-44 rounded-xl border border-black/10 bg-white/95 p-3 text-[12px] text-[#14142b] shadow backdrop-blur">
                    <div className="mb-2 flex items-center justify-between font-semibold">
                      Legend
                      <button onClick={() => setLegend(false)} aria-label="Hide legend">
                        <X size={14} />
                      </button>
                    </div>
                    {[
                      ["#a78bfa", "Friends"],
                      ["#a855f7", "Your posts"],
                      ["#f59e0b", "Places / favourites"],
                      ["#e11d48", "Events"],
                      ["#7c3aed", "Concerts"],
                    ].map(([c, l]) => (
                      <div key={l} className="mt-1.5 flex items-center gap-2 text-[#14142b]/80">
                        <span className="h-3 w-3 rounded-full" style={{ background: c }} /> {l}
                      </div>
                    ))}
                  </div>
                )}
                <div className="absolute bottom-3.5 left-3.5 z-[500] rounded-xl border border-black/10 bg-white/95 px-3 py-2 text-[#14142b] shadow backdrop-blur">
                  <div className="mb-1.5 text-[12px] font-semibold">Your friends here</div>
                  <Faces people={friends} size={28} max={5} />
                </div>
                <button onClick={() => setFlexFor("here")} className={`${btnPrimary} absolute bottom-3.5 right-3.5 z-[500] flex items-center gap-2 shadow-lg`}>
                  <Sparkles size={15} /> Flex a location
                </button>
              </section>
              {detail}
            </div>

            {/* rails */}
            <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-[1.25fr_1fr_1fr_0.8fr]">
              <section className={`${card} p-4`}>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-[16px] font-bold"><Star size={18} className="fill-amber-400 text-amber-400" /> Places you&apos;ll love</h3>
                  <button onClick={() => setView("foryou")} className="text-[12px] font-semibold text-[#7c3aed]">See all →</button>
                </div>
                <div className="grid grid-cols-3 gap-2.5">{ranked.slice(0, 3).map((s) => placeCard(s))}</div>
              </section>

              <section className={`${card} p-4`}>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-[16px] font-bold"><span className="text-[#7c3aed]">♪</span> Your artists are coming</h3>
                  <button onClick={() => (setView("events"), setEventTab("concert"))} className="text-[12px] font-semibold text-[#7c3aed]">See all →</button>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => openOnMap(myArtistShow.id)}>
                    <Photo src={myArtistShow.photo} className="h-40 w-28 rounded-xl" />
                  </button>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="text-[15px] font-semibold leading-5">{myArtistShow.title}</div>
                    <div className="mt-1 text-[12px] text-[#14142b]/60">{eventWhen(myArtistShow, now)}</div>
                    <div className="truncate text-[12px] text-[#14142b]/60">{myArtistShow.venue}</div>
                    <div className="mt-1 text-[12px] text-[#14142b]/50">{myArtistShow.friendsInterested + (goingSet.has(myArtistShow.id) ? 1 : 0)} friends interested</div>
                    <button onClick={() => (toggle(going, setGoing, myArtistShow.id), toast(goingSet.has(myArtistShow.id) ? "Removed from your plans" : "Marked as interested."))} className={`${goingSet.has(myArtistShow.id) ? "bg-black/5" : "bg-gradient-to-r from-[#7c3aed] to-[#4f46e5]"} mt-auto rounded-full px-4 py-2 text-[13px] font-semibold`}>
                      {goingSet.has(myArtistShow.id) ? "Interested ✓" : "Interested"}
                    </button>
                  </div>
                </div>
              </section>

              <section className={`${card} p-4`}>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-[16px] font-bold"><CalendarDays size={18} className="text-emerald-400" /> Happening in {PUNE.name}</h3>
                  <button onClick={() => setView("events")} className="text-[12px] font-semibold text-[#7c3aed]">See all →</button>
                </div>
                <ul className="space-y-3">
                  {upcoming.filter((e) => e.kind === "event").slice(0, 3).map((e) => (
                    <li key={e.id}>
                      <button onClick={() => openOnMap(e.id)} className="flex w-full items-center gap-3 text-left">
                        <Photo src={e.photo} className="h-12 w-12 shrink-0 rounded-xl" />
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-semibold">{e.title}</span>
                          <span className="block text-[12px] text-[#14142b]/55">{eventWhen(e, now)} · {e.venue.split(",")[0]}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>

              {radar && (
                <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#7c3aed] via-[#6d28d9] to-[#4c1d95] p-4 text-white">
                  <button onClick={() => setRadar(false)} aria-label="Dismiss" className="absolute right-3 top-3 text-white/80"><X size={16} /></button>
                  <h3 className="text-[24px] font-extrabold leading-7">Weekend<br />Radar ✨</h3>
                  <p className="mt-1 text-[12px] text-white/80">Curated just for you</p>
                  <div className="mt-3 flex -space-x-3">
                    {[ranked[0]?.place.photo, EVENTS[0].photo, ranked[1]?.place.photo].map((src, i) => (
                      <Photo key={i} src={src} className="h-14 w-14 rounded-full border-2 border-white/80" />
                    ))}
                  </div>
                  <button onClick={() => (setView("events"), setEventTab("all"))} className="mt-4 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-[#4c1d95]">Explore this weekend →</button>
                </section>
              )}
            </div>
          </>
        )}

        {/* ---------------- FOR YOU ---------------- */}
        {view === "foryou" && (
          <section className="space-y-4">
            <div className={`${card} flex flex-wrap items-center gap-3 p-4`}>
              <Sparkles size={18} className="text-[#7c3aed]" />
              <span className="text-[14px] font-semibold">Picked for you from</span>
              {["Your friends' visits", "Cafés you go to", "Artists you follow", "Saved places"].map((t) => (
                <span key={t} className="rounded-full bg-black/5 px-3 py-1 text-[12px]">{t}</span>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{ranked.map((s) => placeCard(s, true))}</div>
          </section>
        )}

        {/* ---------------- EVENTS ---------------- */}
        {view === "events" && (
          <section className="space-y-4">
            <div className="flex gap-2">
              {([["all", "All"], ["concert", "Concerts"], ["event", "Events"], ["going", "I'm interested"]] as const).map(([id, l]) => (
                <Chip key={id} active={eventTab === id} onClick={() => setEventTab(id)}>{l}</Chip>
              ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              {upcoming.filter((e) => (eventTab === "all" ? true : eventTab === "going" ? goingSet.has(e.id) : e.kind === eventTab)).map(eventCard)}
            </div>
            {eventTab === "going" && going.length === 0 && <p className="text-[14px] text-[#14142b]/50">Tap Interested on an event and it shows up here.</p>}
          </section>
        )}

        {/* ---------------- MEMORIES ---------------- */}
        {view === "memories" && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold">Your Atlas log</h2>
              <button onClick={() => setFlexFor("here")} className={btnPrimary}>+ New check-in</button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...checkins].sort((a, b) => b.at - a.at).map((c) => (
                <article key={c.id} className={`${card} overflow-hidden`}>
                  <Photo src={c.photo} className="h-40 w-full" />
                  <div className="space-y-1 p-3">
                    <div className="text-[15px] font-semibold">{c.name}</div>
                    <div className="text-[12px] text-[#14142b]/50">{ago(now - c.at)} · {c.audience === "public" ? "Public" : c.audience === "close" ? "Close friends" : "Friends"}{c.live ? " · Live" : ""}</div>
                    {c.caption && <p className="text-[13px] text-[#14142b]/80">{c.caption}</p>}
                  </div>
                </article>
              ))}
              {[{ id: "pashan-lake", y: 1 }, { id: "sinhagad", y: 2 }, { id: "goodluck", y: 1 }].map(({ id, y }) => {
                const p = placeById(id)!;
                return (
                  <article key={`m-${id}`} className={`${card} overflow-hidden`}>
                    <div className="relative">
                      <Photo src={p.gallery[0]} className="h-40 w-full" />
                      <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">On this day · {y} year{y > 1 ? "s" : ""} ago</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 p-3">
                      <div>
                        <div className="text-[15px] font-semibold">{p.name}</div>
                        <div className="text-[12px] text-[#14142b]/50">with {friends.slice(0, 2).map((f) => f.name).join(" & ") || "friends"}</div>
                      </div>
                      <button onClick={() => setFlexFor(p.id)} className="rounded-full bg-black/5 px-3 py-1.5 text-[12px] font-semibold">Go again</button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* ---------------- FRIENDS ---------------- */}
        {view === "friends" && (
          <section className="grid gap-3 md:grid-cols-2">
            {friends.map((f) => {
              const pl = placeById(f.placeId)!;
              return (
                <div key={f.id} className={`${card} flex items-center gap-3 p-3`}>
                  <Photo src={f.avatar} className="h-12 w-12 shrink-0 rounded-full border-2 border-[#7c3aed]" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-semibold">{f.name}</div>
                    <div className="truncate text-[12px] text-[#14142b]/60">at {pl.name} · {ago(f.agoMinutes * 60000)}</div>
                    <div className="text-[12px] text-[#14142b]/40">{fmtKm(distanceKm(user, f))} from you</div>
                  </div>
                  <button onClick={() => (openOnMap(pl.id), setFilter("all"))} className="rounded-full bg-black/5 px-3 py-1.5 text-[12px] font-semibold">Show</button>
                  <button onClick={() => toast(`Meet-up ping sent to ${f.name}`)} className={btnPrimary + " !px-3 !py-1.5 !text-[12px]"}>Ping</button>
                </div>
              );
            })}
          </section>
        )}

        <p className="pt-2 text-center text-[11px] text-[#14142b]/30">Atlas shows sample data for Pune. Map © OpenStreetMap contributors, © CARTO.</p>
      </div>

      {flexFor && (
        <FlexModal
          initialPlace={flexFor}
          user={user}
          onClose={() => setFlexFor(null)}
          onPost={(c) => {
            setCheckins([c, ...checkins]);
            setFlexFor(null);
            setView("map");
            setFilter("all");
            flyTo(c.lat, c.lng, 15);
            toast(c.live ? "You're live on Atlas for the next hour." : `Flexed at ${c.name}!`);
          }}
        />
      )}
    </div>
  );
}

function FlexModal({ initialPlace, user, onClose, onPost }: { initialPlace: string; user: { lat: number; lng: number }; onClose: () => void; onPost: (c: Checkin) => void }) {
  const [where, setWhere] = useState(initialPlace);
  const [caption, setCaption] = useState("");
  const [audience, setAudience] = useState<Checkin["audience"]>("friends");
  const [live, setLive] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const p = where === "here" ? null : placeById(where);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const post = () => {
    const base = p ?? { name: "My current location", lat: user.lat, lng: user.lng, photo: `https://picsum.photos/seed/atlas-me-${Date.now() % 50}/800/600`, id: null as string | null };
    onPost({ id: String(Date.now()), name: base.name, lat: base.lat, lng: base.lng, placeId: p?.id ?? null, caption: caption.trim(), audience, live, at: Date.now(), photo: base.photo });
  };

  return (
    <div className="fixed inset-0 z-[3000] flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-black/10 bg-white p-5 text-[#14142b] sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-[18px] font-bold"><Sparkles size={18} className="text-[#7c3aed]" /> Flex a location</h2>
          <button onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <div className="relative mb-4 overflow-hidden rounded-2xl">
          <Photo src={p?.photo} className="h-40 w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          <div className="absolute bottom-3 left-3 right-3 text-white">
            <div className="text-[16px] font-bold">{p?.name ?? "My current location"}</div>
            <div className="text-[12px] text-[#14142b]/70">{p ? `${p.area}, Pune` : "Shared from your device"}</div>
          </div>
        </div>
        <label className="mb-1 block text-[12px] font-semibold text-[#14142b]/60">Where are you?</label>
        <select value={where} onChange={(e) => setWhere(e.target.value)} className="mb-3 w-full rounded-xl border border-black/10 bg-[#f1f0f7] px-3 py-2.5 text-[14px] outline-none">
          <option value="here">📍 My current location</option>
          {PLACES.map((x) => (
            <option key={x.id} value={x.id}>{CATEGORY_ICON[x.category]} {x.name}</option>
          ))}
        </select>
        <label className="mb-1 block text-[12px] font-semibold text-[#14142b]/60">Caption</label>
        <textarea value={caption} onChange={(e) => setCaption(e.target.value.slice(0, 140))} rows={2} placeholder="What's the vibe?" className="mb-3 w-full resize-none rounded-xl border border-black/10 bg-[#f1f0f7] px-3 py-2.5 text-[14px] outline-none placeholder:text-[#14142b]/30" />
        <label className="mb-1 block text-[12px] font-semibold text-[#14142b]/60">Who can see it</label>
        <div className="mb-3 flex gap-2">
          {([["friends", "Friends"], ["close", "Close friends"], ["public", "Public"]] as const).map(([id, l]) => (
            <button key={id} onClick={() => setAudience(id)} className={`flex-1 rounded-full px-3 py-2 text-[12px] font-semibold ${audience === id ? "bg-[#7c3aed] text-white" : "bg-black/5"}`}>{l}</button>
          ))}
        </div>
        <button onClick={() => setLive((v) => !v)} className="mb-4 flex w-full items-center justify-between rounded-xl bg-[#f1f0f7] px-3 py-3 text-left text-[13px]">
          <span><b className="block text-[14px]"><Heart size={13} className="mr-1.5 inline text-rose-400" />Share live for 1 hour</b><span className="text-[#14142b]/50">Friends can see you move on the map</span></span>
          <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition ${live ? "bg-[#7c3aed]" : "bg-black/20"}`}><span className={`h-5 w-5 rounded-full bg-white transition ${live ? "translate-x-5" : ""}`} /></span>
        </button>
        <button onClick={post} className={`${btnPrimary} w-full !py-3 !text-[14px]`}>Post to Atlas</button>
      </div>
    </div>
  );
}
