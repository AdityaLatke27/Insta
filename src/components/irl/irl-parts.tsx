"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, ChevronLeft, Flag, MapPin, Navigation, Send, Trash2, X, Zap } from "lucide-react";
import { PLACES, PUNE } from "@/lib/atlas-data";
import {
  DEMO_USERS,
  MISSIONS,
  completionBonus,
  difficultyXp,
  levelInfo,
  objXp,
  progress,
  type Difficulty,
  type IrlState,
  type Mission,
} from "@/lib/irl-data";
import { Avatar, Modal, PrimaryButton, SecondaryButton } from "../ui";
import type { MapMarker } from "../atlas/atlas-map";
import "./irl.css";

export const AtlasMap = dynamic(() => import("../atlas/atlas-map"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 animate-pulse bg-secondary" />,
});

export const IG_GRADIENT = "bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5]";

export function Bar({ pct, className = "" }: { pct: number; className?: string }) {
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-secondary ${className}`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="irl-xp-fill h-full rounded-full" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Pill({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}>{children}</span>;
}

export const diffColor: Record<Difficulty, string> = {
  Easy: "bg-emerald-500 text-white",
  Medium: "bg-amber-500 text-white",
  Hard: "bg-rose-500 text-white",
};

export function Cover({ src, accent, className = "" }: { src?: string; accent: [string, string]; className?: string }) {
  const [bad, setBad] = useState(false);
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ backgroundImage: `linear-gradient(135deg, ${accent[0]}, ${accent[1]})` }}>
      {src && !bad && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" onError={() => setBad(true)} className="absolute inset-0 h-full w-full object-cover" draggable={false} />
      )}
    </div>
  );
}

export function useCountUp(target: number, ms = 1100) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

export function fmtDate(ts: number) {
  return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

// ---------------- mission card ----------------

export function MissionCard({ m, state, onOpen, delay = 0 }: { m: Mission; state: IrlState; onOpen: () => void; delay?: number }) {
  const p = progress(state, m);
  return (
    <button onClick={onOpen} style={{ animationDelay: `${delay}ms` }} className="irl-card irl-rise group relative block h-[320px] w-full overflow-hidden rounded-2xl text-left text-white">
      <Cover src={m.image} accent={m.accent} className="absolute inset-0 transition-transform duration-500 group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/30" />
      <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <Pill className={diffColor[m.difficulty]}>{m.difficulty}</Pill>
          {m.squad && <Pill className="bg-black/55 backdrop-blur">👥 Squad</Pill>}
          {m.custom && <Pill className="bg-black/55 backdrop-blur">Custom</Pill>}
        </div>
        <Pill className="bg-black/55 backdrop-blur">
          <Zap size={12} className="fill-amber-300 text-amber-300" /> {m.xp} XP
        </Pill>
      </div>
      <div className="absolute inset-x-4 bottom-4">
        <div className="text-[28px] leading-none">{m.emoji}</div>
        <h3 className="mt-1.5 text-xl font-bold leading-6">{m.title}</h3>
        <p className="mt-0.5 line-clamp-2 text-[13px] text-white/80">{m.tagline}</p>
        <div className="mt-2 flex items-center gap-3 text-xs text-white/80">
          <span className="flex items-center gap-1"><MapPin size={12} /> {m.objectives.length} stops</span>
          <span>{m.est}</span>
          <span className="truncate">{m.area}</span>
        </div>
        <div className="mt-3 flex items-center gap-3">
          {p.status === "completed" ? (
            <Pill className="bg-emerald-500 text-white"><Check size={12} /> Completed</Pill>
          ) : (
            <>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25">
                <div className="irl-xp-fill h-full rounded-full" style={{ width: `${p.pct}%` }} />
              </div>
              <span className="text-xs font-semibold">{p.status === "new" ? "Not started" : `${p.done}/${p.total}`}</span>
            </>
          )}
        </div>
      </div>
    </button>
  );
}

// ---------------- map helpers ----------------

export function centerOf(points: { lat: number; lng: number }[]) {
  const lat = points.reduce((a, p) => a + p.lat, 0) / points.length;
  const lng = points.reduce((a, p) => a + p.lng, 0) / points.length;
  const spread = Math.max(...points.map((p) => Math.abs(p.lat - lat)), ...points.map((p) => Math.abs(p.lng - lng)));
  const zoom = spread > 0.15 ? 10 : spread > 0.07 ? 11 : spread > 0.03 ? 12 : 13;
  return { lat, lng, zoom };
}

export function stopMarkers(m: Mission, doneIds: string[]): MapMarker[] {
  return m.objectives.map((o, i) => {
    const done = doneIds.includes(o.id);
    return { id: o.id, kind: done ? "post" : "place", badge: done ? "✓" : String(i + 1), lat: o.lat, lng: o.lng, img: o.photo, title: `${i + 1}. ${o.title}`, sub: o.name };
  });
}

// ---------------- mission detail sheet ----------------

export function MissionSheet({
  m,
  state,
  onClose,
  onStart,
  onToggle,
  onChallenge,
  onDelete,
  onShare,
}: {
  m: Mission;
  state: IrlState;
  onClose: () => void;
  onStart: () => void;
  onToggle: (objId: string) => void;
  onChallenge: () => void;
  onDelete: () => void;
  onShare: () => void;
}) {
  const p = progress(state, m);
  const doneIds = useMemo(() => state.done[m.id] ?? [], [state.done, m.id]);
  const [sel, setSel] = useState<string | null>(null);
  const c = useMemo(() => centerOf(m.objectives), [m]);
  const [fly, setFly] = useState<{ lat: number; lng: number; zoom?: number; nonce: number }>({ ...c, nonce: 1 });
  const markers = useMemo(() => stopMarkers(m, doneIds), [m, doneIds]);
  const completedAt = state.completed[m.id];
  const pick = (id: string) => {
    const o = m.objectives.find((x) => x.id === id);
    if (!o) return;
    setSel(id);
    setFly((f) => ({ lat: o.lat, lng: o.lng, zoom: 15, nonce: f.nonce + 1 }));
  };
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="animate-fade fixed inset-0 z-50 flex justify-end bg-[var(--overlay)]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="irl-slide flex h-full w-full max-w-[640px] flex-col overflow-y-auto bg-bg text-fg shadow-2xl">
        <div className="relative h-[240px] shrink-0 text-white">
          <Cover src={m.image} accent={m.accent} className="absolute inset-0" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/40" />
          <button onClick={onClose} aria-label="Back" className="absolute left-3 top-3 rounded-full bg-black/50 p-2 backdrop-blur">
            <ChevronLeft size={22} />
          </button>
          <div className="absolute inset-x-5 bottom-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <Pill className={diffColor[m.difficulty]}>{m.difficulty}</Pill>
              <Pill className="bg-black/55 backdrop-blur"><Zap size={12} className="fill-amber-300 text-amber-300" /> {m.xp} XP</Pill>
              <Pill className="bg-black/55 backdrop-blur"><MapPin size={12} /> {m.objectives.length} stops</Pill>
              <Pill className="bg-black/55 backdrop-blur">{m.est}</Pill>
              {m.squad && <Pill className="bg-black/55 backdrop-blur">👥 Squad</Pill>}
            </div>
            <h2 className="mt-2 text-2xl font-bold">{m.emoji} {m.title}</h2>
            <p className="text-[13px] text-white/80">{m.area}</p>
          </div>
        </div>

        <div className="space-y-5 p-5">
          <p className="text-[15px] leading-6">{m.description}</p>

          <div className="rounded-xl border border-border p-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-semibold">{p.status === "completed" ? "Mission complete" : p.status === "new" ? "Not started" : "Your progress"}</span>
              <span className="text-muted">{p.done}/{p.total} stops · {p.pct}%</span>
            </div>
            <Bar pct={p.pct} />
            <p className="mt-2 text-xs text-muted">
              {objXp(m)} XP per stop + {completionBonus(m)} XP completion bonus = {m.xp} XP total.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {p.status === "new" && <PrimaryButton onClick={onStart} className="flex items-center gap-1.5 !px-5"><Flag size={15} /> Start mission</PrimaryButton>}
              {p.status === "active" && <span className="rounded-lg bg-secondary px-4 py-[7px] text-sm font-semibold">In progress · tap each stop as you reach it</span>}
              {p.status === "completed" && (
                <>
                  <span className="flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-4 py-[7px] text-sm font-semibold text-emerald-600 dark:text-emerald-400"><Check size={15} /> Completed {fmtDate(completedAt)}</span>
                  <PrimaryButton onClick={onShare}>Share to story</PrimaryButton>
                </>
              )}
              <SecondaryButton onClick={onChallenge} className="flex items-center gap-1.5"><Send size={14} /> Challenge a friend</SecondaryButton>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold">Map</h3>
            <div className="relative isolate h-[260px] overflow-hidden rounded-xl border border-border">
              <AtlasMap markers={markers} selectedId={sel} onSelect={pick} user={{ lat: PUNE.lat, lng: PUNE.lng }} fly={fly} />
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold">Objectives</h3>
            <ol className="space-y-2">
              {m.objectives.map((o, i) => {
                const done = doneIds.includes(o.id);
                const locked = p.status === "new";
                const finished = p.status === "completed";
                return (
                  <li key={o.id} className={`rounded-xl border p-3 transition-colors ${sel === o.id ? "border-link" : "border-border"} ${done ? "bg-emerald-500/5" : ""}`}>
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => onToggle(o.id)}
                        disabled={locked || finished}
                        aria-label={done ? `Uncheck ${o.title}` : `Check in at ${o.title}`}
                        title={locked ? "Start the mission first" : finished ? "Mission complete" : done ? "Undo check-in" : "I'm here! Check in"}
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition ${
                          done ? "border-emerald-500 bg-emerald-500 text-white irl-pop" : "border-border text-transparent hover:border-link"
                        } disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        <Check size={15} strokeWidth={3} />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className={`text-[15px] font-semibold ${done ? "text-muted line-through" : ""}`}>{i + 1}. {o.title}</div>
                        <div className="text-[13px] text-muted">{o.hint}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted">
                          <button onClick={() => pick(o.id)} className="flex items-center gap-1 font-medium text-link-text hover:underline"><MapPin size={12} /> {o.name}, {o.area}</button>
                          <a href={`https://www.google.com/maps/dir/?api=1&destination=${o.lat},${o.lng}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:underline"><Navigation size={12} /> Directions</a>
                          <span className="font-semibold text-amber-600">+{objXp(m)} XP</span>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
            {p.status === "new" && <p className="mt-2 text-xs text-muted">Start the mission to check in at stops. This is a demo, so check-ins are manual and not verified by GPS.</p>}
          </div>

          {m.custom && (
            <div className="border-t border-separator pt-4">
              {confirmDelete ? (
                <div className="flex items-center gap-2 text-sm">
                  <span>Delete this mission and its progress?</span>
                  <button onClick={onDelete} className="font-semibold text-danger">Delete</button>
                  <button onClick={() => setConfirmDelete(false)} className="text-muted">Cancel</button>
                </div>
              ) : (
                <button onClick={() => setConfirmDelete(true)} className="flex items-center gap-1.5 text-sm text-danger"><Trash2 size={14} /> Delete custom mission</button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------- create mission ----------------

const PALETTE: [string, string][] = [["#6366f1", "#ec4899"], ["#0ea5e9", "#10b981"], ["#f59e0b", "#ef4444"], ["#8b5cf6", "#06b6d4"], ["#14b8a6", "#84cc16"]];
const EMOJIS = ["🧭", "🚲", "🌮", "🎧", "📚", "🌿", "🎨", "🛶"];

export function CreateMissionModal({ onClose, onCreate }: { onClose: () => void; onCreate: (m: Mission, friendIds: string[]) => void }) {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("Easy");
  const [stops, setStops] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [friends, setFriends] = useState<string[]>([]);
  const [error, setError] = useState("");
  const list = PLACES.filter((p) => !q || `${p.name} ${p.area}`.toLowerCase().includes(q.toLowerCase()));
  const xp = difficultyXp(difficulty, Math.max(stops.length, 1));

  const toggleStop = (id: string) => setStops((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 6 ? s : [...s, id]));

  const submit = () => {
    if (!title.trim()) return setError("Give your mission a name.");
    if (stops.length < 2) return setError("Pick at least 2 stops.");
    const now = Date.now();
    const id = `custom-${now}`;
    const picks = stops.map((s) => PLACES.find((p) => p.id === s)!);
    const accent = PALETTE[now % PALETTE.length];
    onCreate(
      {
        id,
        title: title.trim().slice(0, 40),
        tagline: `${picks.length} stops in ${picks[0].area}${picks.length > 1 ? " and beyond" : ""}`,
        description: desc.trim() || `A custom ${difficulty.toLowerCase()} mission through ${picks.map((p) => p.name).join(", ")}.`,
        difficulty,
        xp: difficultyXp(difficulty, picks.length),
        area: picks[0].area,
        image: picks[0].photo,
        accent,
        emoji,
        est: `${Math.max(1, Math.round(picks.length * 0.75))} hrs`,
        custom: true,
        objectives: picks.map((p, i) => ({ id: `${id}-${i + 1}`, title: `Visit ${p.name}`, hint: p.blurb, name: p.name, area: p.area, lat: p.lat, lng: p.lng, photo: p.photo })),
      },
      friends,
    );
  };

  return (
    <Modal onClose={onClose} className="max-h-[92vh] w-full max-w-[520px] overflow-y-auto">
      <div className="space-y-4 p-5">
        <h2 className="text-lg font-bold">Create a mission</h2>
        <div>
          <label className="mb-1 block text-xs font-semibold text-muted">Name</label>
          <input value={title} onChange={(e) => (setTitle(e.target.value), setError(""))} maxLength={40} placeholder="e.g. Sunday Brunch Crawl" className="w-full rounded-lg border border-border bg-field px-3 py-2 text-sm outline-none focus:border-fg/40" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-muted">Description (optional)</label>
          <textarea value={desc} onChange={(e) => setDesc(e.target.value.slice(0, 200))} rows={2} placeholder="What's the plan?" className="w-full resize-none rounded-lg border border-border bg-field px-3 py-2 text-sm outline-none focus:border-fg/40" />
        </div>
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-semibold text-muted">Difficulty</label>
            <div className="flex gap-1.5">
              {(["Easy", "Medium", "Hard"] as Difficulty[]).map((d) => (
                <button key={d} onClick={() => setDifficulty(d)} className={`flex-1 rounded-lg px-2 py-2 text-xs font-semibold ${difficulty === d ? "bg-link text-white" : "bg-secondary"}`}>{d}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-muted">Icon</label>
            <div className="flex flex-wrap gap-1">
              {EMOJIS.map((e) => (
                <button key={e} onClick={() => setEmoji(e)} className={`h-8 w-8 rounded-lg text-base ${emoji === e ? "bg-link/20 ring-2 ring-link" : "bg-secondary"}`}>{e}</button>
              ))}
            </div>
          </div>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between text-xs font-semibold text-muted">
            <label>Stops ({stops.length}/6, tap in the order you&apos;ll visit)</label>
            <span className="text-amber-600">{xp} XP</span>
          </div>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search places" className="mb-2 w-full rounded-lg border border-border bg-field px-3 py-2 text-sm outline-none" />
          <ul className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-border p-1">
            {list.map((p) => {
              const idx = stops.indexOf(p.id);
              return (
                <li key={p.id}>
                  <button onClick={() => toggleStop(p.id)} className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-hover ${idx >= 0 ? "bg-link/10" : ""}`}>
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${idx >= 0 ? "bg-link text-white" : "border border-border"}`}>{idx >= 0 ? idx + 1 : ""}</span>
                    <span className="flex-1 truncate">{p.name}</span>
                    <span className="text-xs text-muted">{p.area}</span>
                  </button>
                </li>
              );
            })}
            {list.length === 0 && <li className="p-3 text-center text-sm text-muted">No places match.</li>}
          </ul>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-muted">Challenge friends (optional)</label>
          <div className="flex flex-wrap gap-2">
            {DEMO_USERS.filter((u) => u.friend).map((u) => (
              <button key={u.id} onClick={() => setFriends((f) => (f.includes(u.id) ? f.filter((x) => x !== u.id) : [...f, u.id]))} className={`flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-3 text-xs font-medium ${friends.includes(u.id) ? "border-link bg-link/10" : "border-border"}`}>
                <Avatar src={u.avatar} size={22} /> {u.name.split(" ")[0]}
              </button>
            ))}
          </div>
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-2">
          <SecondaryButton onClick={onClose}>Cancel</SecondaryButton>
          <PrimaryButton onClick={submit}>Create mission</PrimaryButton>
        </div>
      </div>
    </Modal>
  );
}

// ---------------- challenge a friend ----------------

export function ChallengeModal({ state, missionId, onClose, onSend }: { state: IrlState; missionId: string | null; onClose: () => void; onSend: (missionId: string, friendIds: string[], message: string) => void }) {
  const ms = useMemo(() => [...state.custom, ...MISSIONS], [state.custom]);
  const [mid, setMid] = useState(missionId ?? ms[0].id);
  const [friends, setFriends] = useState<string[]>([]);
  const [msg, setMsg] = useState("Think you can beat me? 😏");
  const m = ms.find((x) => x.id === mid);
  return (
    <Modal onClose={onClose} className="max-h-[92vh] w-full max-w-[460px] overflow-y-auto">
      <div className="space-y-4 p-5">
        <h2 className="text-lg font-bold">Challenge friends</h2>
        <div>
          <label className="mb-1 block text-xs font-semibold text-muted">Mission</label>
          <select value={mid} onChange={(e) => setMid(e.target.value)} className="w-full rounded-lg border border-border bg-field px-3 py-2 text-sm outline-none">
            {ms.map((x) => <option key={x.id} value={x.id}>{x.emoji} {x.title} · {x.xp} XP</option>)}
          </select>
          {m && <p className="mt-1 text-xs text-muted">{m.objectives.length} stops · {m.difficulty} · winner gets a bonus when the mission is completed.</p>}
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-muted">Who? (demo friends)</label>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_USERS.filter((u) => u.friend).map((u) => (
              <button key={u.id} onClick={() => setFriends((f) => (f.includes(u.id) ? f.filter((x) => x !== u.id) : [...f, u.id]))} className={`flex items-center gap-2 rounded-xl border p-2 text-left text-sm ${friends.includes(u.id) ? "border-link bg-link/10" : "border-border"}`}>
                <Avatar src={u.avatar} size={28} />
                <span className="truncate">{u.name}</span>
                {friends.includes(u.id) && <Check size={14} className="ml-auto text-link" />}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-muted">Message</label>
          <textarea value={msg} onChange={(e) => setMsg(e.target.value.slice(0, 120))} rows={2} className="w-full resize-none rounded-lg border border-border bg-field px-3 py-2 text-sm outline-none" />
        </div>
        <div className="flex justify-end gap-2">
          <SecondaryButton onClick={onClose}>Cancel</SecondaryButton>
          <PrimaryButton disabled={!friends.length} onClick={() => onSend(mid, friends, msg.trim())}>Send challenge{friends.length > 1 ? "s" : ""}</PrimaryButton>
        </div>
      </div>
    </Modal>
  );
}

// ---------------- completion screen ----------------

const CONFETTI = ["#feda75", "#fa7e1e", "#d62976", "#962fbf", "#4f5bd5", "#34d399"];

export function Celebration({
  m,
  state,
  me,
  levelBefore,
  xpEarned,
  winBonus,
  shared,
  onShare,
  onClose,
  toast,
}: {
  m: Mission;
  state: IrlState;
  me: { username: string; avatar: string | null };
  levelBefore: number | null;
  xpEarned: number;
  winBonus: number;
  shared: boolean;
  onShare: () => void;
  onClose: () => void;
  toast: (s: string) => void;
}) {
  const xp = useCountUp(xpEarned + winBonus);
  const total = state.history.reduce((a, h) => a + h.xp, 0);
  const lvl = levelInfo(total);
  const leveledUp = levelBefore !== null && lvl.level > levelBefore;
  const pieces = useMemo(
    () => Array.from({ length: 36 }, (_, i) => ({ left: `${(i * 97) % 100}%`, bg: CONFETTI[i % CONFETTI.length], dx: `${((i * 53) % 160) - 80}px`, rot: `${360 + ((i * 41) % 540)}deg`, dur: `${2.6 + ((i * 7) % 18) / 10}s`, delay: `${((i * 13) % 12) / 10}s` })),
    [],
  );
  const caption = `Just finished "${m.title}" ${m.emoji} ${m.objectives.length} stops, +${m.xp} XP on Instagram IRL! #IRL #Pune`;
  const doneStops = m.objectives;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const save = () => {
    const c = document.createElement("canvas");
    canvasRef.current = c;
    c.width = 1080;
    c.height = 1920;
    const g = c.getContext("2d");
    if (!g) return;
    const grad = g.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, m.accent[0]);
    grad.addColorStop(1, m.accent[1]);
    g.fillStyle = grad;
    g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(0,0,0,0.28)";
    g.fillRect(0, 0, 1080, 1920);
    g.textAlign = "center";
    g.fillStyle = "#fff";
    g.font = "bold 44px sans-serif";
    g.fillText(`@${me.username} · Instagram IRL`, 540, 170);
    g.font = "300px serif";
    g.fillText(m.emoji, 540, 640);
    g.font = "bold 64px sans-serif";
    g.fillText("MISSION COMPLETE", 540, 800);
    g.font = "bold 110px sans-serif";
    const words = m.title.split(" ");
    let line = "";
    let y = 960;
    for (const w of words) {
      const t = line ? `${line} ${w}` : w;
      if (g.measureText(t).width > 920 && line) {
        g.fillText(line, 540, y);
        line = w;
        y += 125;
      } else line = t;
    }
    g.fillText(line, 540, y);
    g.font = "46px sans-serif";
    doneStops.slice(0, 6).forEach((o, i) => g.fillText(`✓ ${o.name}`, 540, y + 110 + i * 66));
    g.font = "bold 90px sans-serif";
    g.fillText(`+${m.xp} XP`, 540, 1700);
    g.font = "42px sans-serif";
    g.fillText(`Level ${lvl.level} · ${lvl.title} · Pune`, 540, 1780);
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `irl-${m.id}.png`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast("Story image saved");
    });
  };

  return (
    <div className="animate-fade fixed inset-0 z-[60] overflow-y-auto bg-[var(--overlay)] backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {pieces.map((p, i) => (
          <span key={i} className="irl-confetti" style={{ left: p.left, background: p.bg, ["--dx" as string]: p.dx, ["--rot" as string]: p.rot, ["--dur" as string]: p.dur, ["--delay" as string]: p.delay }} />
        ))}
      </div>
      <div className="relative mx-auto flex min-h-full max-w-[860px] flex-col items-center justify-center gap-6 p-4 text-white md:flex-row md:gap-10">
        <div className="relative aspect-[9/16] w-[250px] shrink-0 overflow-hidden rounded-3xl shadow-2xl ring-1 ring-white/20 irl-pop">
          <Cover src={m.image} accent={m.accent} className="absolute inset-0" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/25 to-black/80" />
          <div className="absolute inset-x-3 top-3 flex items-center gap-2 text-[12px] font-semibold">
            <Avatar src={me.avatar} size={26} ring="unseen" />
            <span>{me.username}</span>
            <span className="ml-auto rounded-full bg-black/40 px-2 py-0.5 text-[10px]">IRL · Pune</span>
          </div>
          <div className="absolute inset-x-4 top-[26%] text-center">
            <div className="text-[56px] leading-none">{m.emoji}</div>
            <div className="mx-auto mt-2 w-fit -rotate-3 rounded-lg bg-white px-3 py-1 text-[11px] font-extrabold tracking-wide text-black">✅ MISSION COMPLETE</div>
            <div className="mt-3 text-[22px] font-extrabold leading-6">{m.title}</div>
          </div>
          <ul className="absolute inset-x-5 bottom-[18%] space-y-1 text-[12px] font-medium">
            {doneStops.slice(0, 5).map((o) => (
              <li key={o.id} className="flex items-center gap-1.5"><Check size={12} className="text-emerald-300" /> <span className="truncate">{o.name}</span></li>
            ))}
          </ul>
          <div className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-xl bg-black/50 px-3 py-2 text-[12px] font-bold backdrop-blur">
            <span className="flex items-center gap-1"><Zap size={13} className="fill-amber-300 text-amber-300" /> +{m.xp} XP</span>
            <span>Level {lvl.level}</span>
          </div>
        </div>

        <div className="w-full max-w-[380px] space-y-4 text-center md:text-left">
          <div>
            <div className="text-sm font-semibold uppercase tracking-widest text-white/70">Mission complete</div>
            <h2 className="mt-1 text-3xl font-extrabold">{m.title}</h2>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
            <div className="flex items-end justify-center gap-2 md:justify-start">
              <span className="text-5xl font-extrabold tabular-nums">+{xp}</span>
              <span className="pb-1.5 text-lg font-semibold text-amber-300">XP</span>
            </div>
            {winBonus > 0 && <div className="mt-1 text-sm text-emerald-300">Includes +{winBonus} XP friend challenge win 🏆</div>}
            <div className="mt-3 flex items-center justify-between text-xs"><span>Level {lvl.level} · {lvl.title}</span><span>{lvl.into}/{lvl.span} XP</span></div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/20"><div className="irl-xp-fill h-full rounded-full" style={{ width: `${lvl.pct}%` }} /></div>
            {leveledUp && <div className="irl-pop mt-3 rounded-lg bg-amber-400 px-3 py-2 text-center text-sm font-bold text-black">🎉 Level up! You&apos;re now Level {lvl.level}, {lvl.title}</div>}
          </div>
          <div className="irl-pop flex items-center gap-3 rounded-2xl bg-white/10 p-3 text-left backdrop-blur">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-2xl">{m.emoji}</span>
            <div>
              <div className="text-xs uppercase tracking-wide text-white/60">Badge unlocked</div>
              <div className="font-semibold">{m.title}</div>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-2 md:justify-start">
            <button onClick={onShare} disabled={shared} className={`rounded-lg px-4 py-2 text-sm font-semibold ${shared ? "bg-white/20" : IG_GRADIENT}`}>{shared ? "Shared to story ✓" : "Share to your story"}</button>
            <button onClick={save} className="rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/25">Save image</button>
            <button onClick={() => navigator.clipboard?.writeText(caption).then(() => toast("Caption copied"), () => toast("Couldn't copy"))} className="rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/25">Copy caption</button>
          </div>
          <button onClick={onClose} className="rounded-lg bg-white px-6 py-2 text-sm font-semibold text-black">Done</button>
          <p className="text-[11px] text-white/50">Demo: sharing is a local preview, nothing is posted to your real story.</p>
        </div>
        <button onClick={onClose} aria-label="Close" className="absolute right-2 top-2 p-2 text-white"><X size={26} /></button>
      </div>
    </div>
  );
}

