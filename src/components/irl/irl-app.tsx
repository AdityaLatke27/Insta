"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Award, Check, Flame, Flag, Lock, Map as MapIcon, Navigation, Plus, RotateCcw, Send, Sparkles, Target, Trophy, Users, Zap } from "lucide-react";
import { PUNE, ago } from "@/lib/atlas-data";
import {
  DAILY_BONUS,
  MILESTONES,
  MISSION_BADGE,
  STORAGE_KEY,
  WIN_BONUS,
  allMissions,
  completeDaily,
  createMission,
  dailiesFor,
  dateKey,
  deleteMission,
  earnedBadges,
  initialState,
  leaderboard,
  levelInfo,
  loadState,
  missionById,
  objXp,
  outgoingStatus,
  progress,
  respondChallenge,
  sendChallenges,
  startMission,
  summarize,
  toggleObjective,
  totalXp,
  userById,
  type IrlState,
  type Mission,
} from "@/lib/irl-data";
import { Avatar, PrimaryButton, SecondaryButton } from "../ui";
import { useApp } from "../app-context";
import { AtlasMap, Bar, Celebration, ChallengeModal, CreateMissionModal, IG_GRADIENT, MissionCard, MissionSheet, Pill, fmtDate } from "./irl-parts";

type Tab = "missions" | "map" | "daily" | "challenges" | "leaderboard" | "badges";

const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: "missions", label: "Missions", icon: <Target size={16} /> },
  { id: "map", label: "Map", icon: <MapIcon size={16} /> },
  { id: "daily", label: "Daily", icon: <Flame size={16} /> },
  { id: "challenges", label: "Challenges", icon: <Send size={16} /> },
  { id: "leaderboard", label: "Leaderboard", icon: <Trophy size={16} /> },
  { id: "badges", label: "Achievements", icon: <Award size={16} /> },
];

function Empty({ emoji, title, text, action }: { emoji: string; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="irl-rise flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-12 text-center">
      <div className="text-5xl">{emoji}</div>
      <h3 className="mt-3 text-base font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

function Chip({ active, onClick, children }: { active?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition ${active ? "bg-fg text-bg" : "bg-secondary hover:bg-secondary-hover"}`}>
      {children}
    </button>
  );
}

export default function IrlApp() {
  const { me, toast } = useApp();
  const [state, setState] = useState<IrlState>(() => loadState(Date.now()));
  const [now, setNow] = useState(() => Date.now());
  const [tab, setTab] = useState<Tab>("missions");
  const [filter, setFilter] = useState<"all" | "new" | "active" | "completed" | "custom">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [challengeFor, setChallengeFor] = useState<string | null>(null);
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [celebrate, setCelebrate] = useState<{ missionId: string; levelBefore: number | null } | null>(null);
  const [board, setBoard] = useState<"all" | "friends">("all");
  const [mapMission, setMapMission] = useState<string>("all");
  const [mapSel, setMapSel] = useState<string | null>(null);
  const [fly, setFly] = useState<{ lat: number; lng: number; zoom?: number; nonce: number } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  const xp = totalXp(state);
  const lvl = levelInfo(xp);
  const sum = summarize(state, now);
  const missions = useMemo(() => allMissions(state), [state]);
  const badges = earnedBadges(state, now);
  const today = dateKey(now);
  const dailies = dailiesFor(today);
  const dailyDone = (id: string) => state.history.some((h) => h.key === `daily:${today}:${id}`);

  const openMission = missionById(state, openId ?? "");
  const celebMission = celebrate ? missionById(state, celebrate.missionId) : undefined;

  // ---- actions ----
  const start = (id: string) => {
    setState(startMission(state, id, Date.now()));
    toast("Mission started! Check in at each stop.");
  };
  const toggle = (m: Mission, objId: string) => {
    const was = (state.done[m.id] ?? []).includes(objId);
    const r = toggleObjective(state, m, objId, Date.now());
    setState(r.state);
    if (r.justCompleted) setCelebrate({ missionId: m.id, levelBefore: lvl.level });
    else toast(was ? "Check-in removed" : `Checked in! +${objXp(m)} XP`);
  };
  const share = (id: string) => {
    if (!state.shared.includes(id)) setState({ ...state, shared: [...state.shared, id] });
    toast("Added to your story preview (demo)");
  };
  const reset = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    setState(initialState(Date.now()));
    setConfirmReset(false);
    setOpenId(null);
    toast("Demo reset");
  };

  const filtered = missions.filter((m) => {
    const p = progress(state, m).status;
    return filter === "all" ? true : filter === "custom" ? !!m.custom : p === filter;
  });
  const order = (m: Mission) => ({ active: 0, new: 1, completed: 2 })[progress(state, m).status];
  const sorted = [...filtered].sort((a, b) => order(a) - order(b));

  // ---- map tab data ----
  const mapIndex = useMemo(() => {
    const idx = new Map<string, { m: Mission; i: number }>();
    for (const m of missions) m.objectives.forEach((o, i) => idx.set(o.id, { m, i }));
    return idx;
  }, [missions]);
  const mapMarkers = useMemo(
    () =>
      missions
        .filter((m) => mapMission === "all" || m.id === mapMission)
        .flatMap((m) =>
          m.objectives.map((o) => {
            const done = (state.done[m.id] ?? []).includes(o.id);
            return { id: o.id, kind: done ? ("post" as const) : ("place" as const), badge: done ? "✓" : m.emoji, lat: o.lat, lng: o.lng, img: o.photo, title: o.title, sub: `${m.title} · ${o.name}` };
          }),
        ),
    [missions, mapMission, state.done],
  );
  const sel = mapSel ? mapIndex.get(mapSel) : undefined;
  const selObj = sel?.m.objectives[sel.i];

  const rows = leaderboard(state, me, now).filter((u) => board === "all" || u.friend || u.me).map((u, i) => ({ ...u, rank: i + 1 }));
  const myRow = rows.find((r) => r.me);
  const above = myRow && myRow.rank > 1 ? rows[myRow.rank - 2] : null;

  const incoming = state.challenges.filter((c) => c.direction === "in" && c.status === "pending");
  const racing = state.challenges.filter((c) => c.direction === "in" && c.status === "accepted");
  const sent = state.challenges.filter((c) => c.direction === "out");
  const past = state.challenges.filter((c) => c.direction === "in" && (c.status === "won" || c.status === "declined"));

  const allBadges = [
    ...missions.map((m) => ({ ...MISSION_BADGE(m), desc: `Complete ${m.title}` })),
    ...MILESTONES.map((b) => ({ id: b.id, name: b.name, emoji: b.emoji, desc: b.desc })),
  ];
  const earnedIds = new Set(badges.map((b) => b.id));

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    const k = dateKey(d.getTime());
    return { k, label: d.toLocaleDateString("en-IN", { weekday: "narrow" }), done: state.history.some((h) => h.kind === "daily" && h.key.startsWith(`daily:${k}:`) && !h.key.endsWith(":all")), isToday: k === today };
  });

  return (
    <div className="mx-auto max-w-[975px] px-4 pb-28 pt-4 md:px-5 md:pb-10 md:pt-6">
      {/* header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-white ${IG_GRADIENT}`}><Flag size={18} /></span>
            IRL <span className="font-normal text-muted">City Missions</span>
          </h1>
          <p className="mt-0.5 text-[13px] text-muted">Get off the app. Explore {PUNE.name}. Earn XP.</p>
        </div>
        <PrimaryButton onClick={() => setCreating(true)} className="flex items-center gap-1.5"><Plus size={16} /> Create</PrimaryButton>
      </div>

      {/* level card */}
      <section className="mt-4 rounded-2xl border border-border p-4">
        <div className="flex items-center gap-4">
          <Avatar src={me.avatar} size={60} ring="unseen" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3">
              <span className="text-lg font-bold">Level {lvl.level}</span>
              <span className="text-sm font-semibold text-muted">{lvl.title}</span>
            </div>
            <Bar pct={lvl.pct} className="mt-2" />
            <div className="mt-1 flex justify-between text-xs text-muted">
              <span className="flex items-center gap-1"><Zap size={12} className="fill-amber-400 text-amber-400" /> {xp} XP total</span>
              <span>{lvl.span - lvl.into} XP to Level {lvl.level + 1}</span>
            </div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          {[
            [<Flame key="f" size={16} className="text-orange-500" />, `${sum.streak} day streak`],
            [<Check key="c" size={16} className="text-emerald-500" />, `${sum.missions} ${sum.missions === 1 ? "mission" : "missions"}`],
            [<Award key="a" size={16} className="text-fuchsia-500" />, `${badges.length} ${badges.length === 1 ? "badge" : "badges"}`],
          ].map(([icon, label], i) => (
            <div key={i} className="flex items-center justify-center gap-1.5 rounded-xl bg-secondary py-2 font-semibold">{icon} {label}</div>
          ))}
        </div>
      </section>

      {/* demo notice */}
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-secondary px-3 py-2 text-xs text-muted">
        <Pill className="bg-link text-white">DEMO</Pill>
        <span className="flex-1">Missions, friends, challenges and the leaderboard are sample data. Check-ins are manual and your progress is saved only in this browser.</span>
        {confirmReset ? (
          <span className="flex gap-2"><button onClick={reset} className="font-semibold text-danger">Reset all</button><button onClick={() => setConfirmReset(false)}>Cancel</button></span>
        ) : (
          <button onClick={() => setConfirmReset(true)} className="flex items-center gap-1 font-semibold hover:text-fg"><RotateCcw size={12} /> Reset demo</button>
        )}
      </div>

      {/* tabs */}
      <nav className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${tab === t.id ? `${IG_GRADIENT} text-white` : "bg-secondary hover:bg-secondary-hover"}`}>
            {t.icon} {t.label}
            {t.id === "challenges" && incoming.length > 0 && <span className="ml-0.5 rounded-full bg-danger px-1.5 text-[11px] text-white">{incoming.length}</span>}
          </button>
        ))}
      </nav>

      <div className="mt-4">
        {/* ---------------- missions ---------------- */}
        {tab === "missions" && (
          <section className="space-y-4">
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {([["all", "All"], ["active", "In progress"], ["new", "Not started"], ["completed", "Completed"], ["custom", "My missions"]] as const).map(([id, l]) => (
                <Chip key={id} active={filter === id} onClick={() => setFilter(id)}>{l}</Chip>
              ))}
            </div>
            {sorted.length === 0 ? (
              filter === "custom" ? (
                <Empty emoji="🗺️" title="No custom missions yet" text="Pick a few places in Pune and build your own route. Friends can race you on it." action={<PrimaryButton onClick={() => setCreating(true)}>Create a mission</PrimaryButton>} />
              ) : (
                <Empty emoji={filter === "completed" ? "🏁" : "🎯"} title={filter === "completed" ? "Nothing completed yet" : "No missions here"} text={filter === "completed" ? "Finish a mission and its badge shows up here." : "Try another filter."} action={<SecondaryButton onClick={() => setFilter("all")}>Show all missions</SecondaryButton>} />
              )
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {sorted.map((m, i) => (
                  <MissionCard key={m.id} m={m} state={state} onOpen={() => setOpenId(m.id)} delay={i * 50} />
                ))}
              </div>
            )}
          </section>
        )}

        {/* ---------------- map ---------------- */}
        {tab === "map" && (
          <section className="space-y-3">
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              <Chip active={mapMission === "all"} onClick={() => (setMapMission("all"), setMapSel(null), setFly((f) => ({ lat: PUNE.lat, lng: PUNE.lng, zoom: 11, nonce: (f?.nonce ?? 0) + 1 })))}>All missions</Chip>
              {missions.map((m) => (
                <Chip key={m.id} active={mapMission === m.id} onClick={() => (setMapMission(m.id), setMapSel(null), setFly((f) => ({ lat: m.objectives[0].lat, lng: m.objectives[0].lng, zoom: 12, nonce: (f?.nonce ?? 0) + 1 })))}>{m.emoji} {m.title}</Chip>
              ))}
            </div>
            <div className="grid gap-3 lg:grid-cols-[1fr_300px]">
              <div className="relative isolate h-[480px] overflow-hidden rounded-2xl border border-border">
                <AtlasMap markers={mapMarkers} selectedId={mapSel} onSelect={(id) => { setMapSel(id); const e = mapIndex.get(id); if (e) { const o = e.m.objectives[e.i]; setFly((f) => ({ lat: o.lat, lng: o.lng, zoom: 14, nonce: (f?.nonce ?? 0) + 1 })); } }} user={{ lat: PUNE.lat, lng: PUNE.lng }} fly={fly} />
              </div>
              <aside className="rounded-2xl border border-border p-4">
                {sel && selObj ? (
                  <div className="irl-rise space-y-3">
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted">{sel.m.emoji} {sel.m.title} · stop {sel.i + 1}/{sel.m.objectives.length}</div>
                    <h3 className="text-lg font-bold leading-6">{selObj.title}</h3>
                    <p className="text-sm text-muted">{selObj.hint}</p>
                    <p className="text-sm"><span className="font-semibold">{selObj.name}</span>, {selObj.area}</p>
                    <div className="flex flex-wrap gap-2">
                      {progress(state, sel.m).status === "active" && !(state.done[sel.m.id] ?? []).includes(selObj.id) && (
                        <PrimaryButton onClick={() => toggle(sel.m, selObj.id)} className="flex items-center gap-1.5"><Check size={14} /> I&apos;m here</PrimaryButton>
                      )}
                      {(state.done[sel.m.id] ?? []).includes(selObj.id) && <Pill className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"><Check size={12} /> Checked in</Pill>}
                      <SecondaryButton onClick={() => setOpenId(sel.m.id)}>Open mission</SecondaryButton>
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${selObj.lat},${selObj.lng}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-lg bg-secondary px-4 py-[7px] text-sm font-semibold hover:bg-secondary-hover"><Navigation size={14} /> Directions</a>
                    </div>
                    {progress(state, sel.m).status === "new" && <p className="text-xs text-muted">Start this mission to check in.</p>}
                  </div>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center py-8 text-center">
                    <div className="text-4xl">📍</div>
                    <p className="mt-2 text-sm text-muted">Tap a pin to see the stop. Purple ✓ pins are stops you&apos;ve checked in at.</p>
                  </div>
                )}
              </aside>
            </div>
          </section>
        )}

        {/* ---------------- daily ---------------- */}
        {tab === "daily" && (
          <section className="space-y-4">
            <div className="rounded-2xl border border-border p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-bold"><Flame className="text-orange-500" /> {sum.streak} day streak</h2>
                  <p className="text-xs text-muted">Complete at least one daily challenge a day to keep it going. Resets at midnight.</p>
                </div>
                <div className="flex gap-1.5">
                  {week.map((d) => (
                    <div key={d.k} className="flex flex-col items-center gap-1 text-[10px] text-muted">
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full ${d.done ? "bg-orange-500 text-white" : "bg-secondary"} ${d.isToday ? "ring-2 ring-link ring-offset-1 ring-offset-bg" : ""}`}>{d.done && <Check size={12} strokeWidth={3} />}</span>
                      {d.label}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="space-y-3">
              {dailies.map((d, i) => {
                const done = dailyDone(d.id);
                return (
                  <div key={d.id} style={{ animationDelay: `${i * 70}ms` }} className={`irl-rise flex items-center gap-4 rounded-2xl border p-4 ${done ? "border-emerald-500/40 bg-emerald-500/5" : "border-border"}`}>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-2xl">{d.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold">{d.title}</div>
                      <div className="text-[13px] text-muted">{d.desc}</div>
                    </div>
                    {done ? (
                      <Pill className="bg-emerald-500 text-white"><Check size={12} /> Done</Pill>
                    ) : (
                      <PrimaryButton onClick={() => { setState(completeDaily(state, today, d, dailies, Date.now())); toast(`+${d.xp} XP`); }}>+{d.xp} XP</PrimaryButton>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="rounded-xl bg-secondary p-3 text-center text-sm">
              {dailies.every((d) => dailyDone(d.id)) ? `🎉 Daily sweep done! You earned the +${DAILY_BONUS} XP bonus.` : `Finish all three today for a +${DAILY_BONUS} XP sweep bonus. ${dailies.filter((d) => dailyDone(d.id)).length}/3 done.`}
            </p>
          </section>
        )}

        {/* ---------------- challenges ---------------- */}
        {tab === "challenges" && (
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">Race your friends on any mission. Winners get +{WIN_BONUS} XP.</p>
              <PrimaryButton onClick={() => (setChallengeFor(null), setChallengeOpen(true))} className="flex items-center gap-1.5"><Send size={14} /> New challenge</PrimaryButton>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold">Incoming ({incoming.length})</h3>
              {incoming.length === 0 ? (
                <Empty emoji="📭" title="No new challenges" text="When a friend challenges you, it shows up here." />
              ) : (
                <div className="space-y-3">
                  {incoming.map((c) => {
                    const f = userById(c.friendId);
                    const m = missionById(state, c.missionId);
                    if (!f || !m) return null;
                    return (
                      <div key={c.id} className="irl-rise flex flex-wrap items-center gap-3 rounded-2xl border border-border p-4">
                        <Avatar src={f.avatar} size={44} />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm"><b>{f.name}</b> challenged you to <b>{m.emoji} {m.title}</b></div>
                          <div className="text-[13px] text-muted">“{c.message}” · {ago(now - c.ts)}</div>
                          <div className="mt-1 text-xs text-muted">{m.objectives.length} stops · <span className="font-semibold text-amber-600">{m.xp} XP + {WIN_BONUS} win bonus</span></div>
                        </div>
                        <div className="flex gap-2">
                          <PrimaryButton onClick={() => { setState(respondChallenge(state, c.id, true, Date.now())); toast("Challenge accepted! Mission started."); setOpenId(m.id); }}>Accept</PrimaryButton>
                          <SecondaryButton onClick={() => { setState(respondChallenge(state, c.id, false, Date.now())); toast("Challenge declined"); }}>Decline</SecondaryButton>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {racing.length > 0 && (
              <div>
                <h3 className="mb-2 text-sm font-semibold">Racing now ({racing.length})</h3>
                <div className="space-y-3">
                  {racing.map((c) => {
                    const f = userById(c.friendId);
                    const m = missionById(state, c.missionId);
                    if (!f || !m) return null;
                    const p = progress(state, m);
                    return (
                      <button key={c.id} onClick={() => setOpenId(m.id)} className="flex w-full items-center gap-3 rounded-2xl border border-link/40 bg-link/5 p-4 text-left">
                        <Avatar src={f.avatar} size={40} />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold">You vs {f.name.split(" ")[0]}: {m.emoji} {m.title}</div>
                          <Bar pct={p.pct} className="mt-1.5" />
                          <div className="mt-1 text-xs text-muted">{p.done}/{p.total} stops. Finish to win +{WIN_BONUS} XP.</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <h3 className="mb-2 text-sm font-semibold">Sent by you ({sent.length})</h3>
              {sent.length === 0 ? (
                <Empty emoji="⚔️" title="You haven't challenged anyone" text="Pick a mission and dare a friend to beat you to the finish." action={<PrimaryButton onClick={() => (setChallengeFor(null), setChallengeOpen(true))}>Challenge a friend</PrimaryButton>} />
              ) : (
                <div className="space-y-3">
                  {sent.map((c) => {
                    const f = userById(c.friendId);
                    const m = missionById(state, c.missionId);
                    if (!f || !m) return null;
                    const st = outgoingStatus(c, m, now);
                    return (
                      <div key={c.id} className="flex items-center gap-3 rounded-2xl border border-border p-4">
                        <Avatar src={f.avatar} size={40} />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm"><b>{f.name}</b> · {m.emoji} {m.title}</div>
                          <Bar pct={Math.round((st.stops / st.total) * 100)} className="mt-1.5" />
                          <div className="mt-1 text-xs text-muted">{st.label}{st.stops > 0 && ` · ${st.stops}/${st.total} stops`} · sent {ago(now - c.ts)} · simulated</div>
                        </div>
                        {st.finished && <Pill className="bg-amber-500 text-white">Finished first</Pill>}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {past.length > 0 && (
              <div>
                <h3 className="mb-2 text-sm font-semibold">Past</h3>
                <ul className="space-y-2">
                  {past.map((c) => {
                    const f = userById(c.friendId);
                    const m = missionById(state, c.missionId);
                    return (
                      <li key={c.id} className="flex items-center gap-3 rounded-xl bg-secondary px-3 py-2 text-sm">
                        <Avatar src={f?.avatar} size={28} />
                        <span className="flex-1">{f?.name} · {m?.title}</span>
                        <Pill className={c.status === "won" ? "bg-emerald-500 text-white" : "bg-border"}>{c.status === "won" ? `Won +${WIN_BONUS} XP` : "Declined"}</Pill>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* ---------------- leaderboard ---------------- */}
        {tab === "leaderboard" && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-2">
                <Chip active={board === "all"} onClick={() => setBoard("all")}>Pune</Chip>
                <Chip active={board === "friends"} onClick={() => setBoard("friends")}>Friends</Chip>
              </div>
              <span className="text-xs text-muted">Sample players · your row is real</span>
            </div>
            <div className="grid grid-cols-3 items-end gap-3">
              {[1, 0, 2].map((pos) => {
                const u = rows[pos];
                if (!u) return <div key={pos} />;
                return (
                  <div key={u.id} className={`irl-rise flex flex-col items-center rounded-2xl border border-border p-3 text-center ${pos === 0 ? "pb-6 pt-5" : ""} ${u.me ? "border-link bg-link/5" : ""}`}>
                    <div className="text-xl">{["🥇", "🥈", "🥉"][pos]}</div>
                    <Avatar src={u.avatar} size={pos === 0 ? 64 : 52} ring={u.me ? "unseen" : null} className="mt-1" />
                    <div className="mt-2 max-w-full truncate text-sm font-semibold">{u.me ? "You" : u.name.split(" ")[0]}</div>
                    <div className="text-xs text-muted">Lv {u.level}</div>
                    <div className="text-sm font-bold text-amber-600">{u.xp} XP</div>
                  </div>
                );
              })}
            </div>
            <ol className="divide-y divide-separator rounded-2xl border border-border">
              {rows.map((u) => (
                <li key={u.id} className={`flex items-center gap-3 px-4 py-3 ${u.me ? "bg-link/10" : ""}`}>
                  <span className="w-6 text-center text-sm font-bold text-muted">{u.rank}</span>
                  <Avatar src={u.avatar} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{u.me ? `You (@${u.username})` : u.name}</div>
                    <div className="text-xs text-muted">Level {u.level} · {u.missions} {u.missions === 1 ? "mission" : "missions"}</div>
                  </div>
                  <span className="text-sm font-bold tabular-nums">{u.xp} XP</span>
                </li>
              ))}
            </ol>
            {myRow && (
              <p className="rounded-xl bg-secondary p-3 text-center text-sm">
                {above ? <>You&apos;re <b>#{myRow.rank}</b>. Earn <b>{above.xp - myRow.xp + 1} XP</b> to pass {above.name.split(" ")[0]}.</> : <>You&apos;re <b>#1</b>! 🏆 Keep exploring to stay on top.</>}
              </p>
            )}
          </section>
        )}

        {/* ---------------- achievements ---------------- */}
        {tab === "badges" && (
          <section className="space-y-6">
            <div>
              <h2 className="mb-2 text-sm font-semibold">Badges ({badges.length}/{allBadges.length})</h2>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
                {allBadges.map((b) => {
                  const got = earnedIds.has(b.id);
                  return (
                    <div key={b.id} title={b.desc} className={`flex flex-col items-center rounded-2xl border p-3 text-center ${got ? "border-border" : "border-dashed border-border opacity-60"}`}>
                      <span className={`flex h-14 w-14 items-center justify-center rounded-full text-3xl ${got ? `${IG_GRADIENT} irl-pop` : "bg-secondary grayscale"}`}>{got ? b.emoji : <Lock size={20} className="text-muted" />}</span>
                      <div className="mt-2 line-clamp-1 text-xs font-semibold">{b.name}</div>
                      <div className="line-clamp-2 text-[11px] text-muted">{b.desc}</div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div>
              <h2 className="mb-2 text-sm font-semibold">Achievement history</h2>
              {state.history.length === 0 ? (
                <Empty emoji="🌱" title="Your story starts here" text="Check in at a stop, finish a daily challenge or create a mission. Every XP you earn is logged here." action={<PrimaryButton onClick={() => setTab("missions")}>Browse missions</PrimaryButton>} />
              ) : (
                <ul className="divide-y divide-separator rounded-2xl border border-border">
                  {[...state.history].sort((a, b) => b.ts - a.ts).slice(0, 40).map((h) => (
                    <li key={h.key} className="flex items-center gap-3 px-4 py-3 text-sm">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary">
                        {h.kind === "mission" ? <Trophy size={15} /> : h.kind === "daily" ? <Flame size={15} /> : h.kind === "challenge" ? <Users size={15} /> : h.kind === "create" ? <Sparkles size={15} /> : <Check size={15} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{h.text}</div>
                        <div className="text-xs text-muted">{fmtDate(h.ts)} · {ago(now - h.ts)}</div>
                      </div>
                      <span className="font-bold text-amber-600">+{h.xp} XP</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}
      </div>

      {/* overlays */}
      {openMission && (
        <MissionSheet
          key={openMission.id}
          m={openMission}
          state={state}
          onClose={() => setOpenId(null)}
          onStart={() => start(openMission.id)}
          onToggle={(oid) => toggle(openMission, oid)}
          onChallenge={() => (setChallengeFor(openMission.id), setChallengeOpen(true))}
          onDelete={() => (setState(deleteMission(state, openMission.id)), setOpenId(null), toast("Mission deleted"))}
          onShare={() => setCelebrate({ missionId: openMission.id, levelBefore: null })}
        />
      )}
      {creating && (
        <CreateMissionModal
          onClose={() => setCreating(false)}
          onCreate={(m, friendIds) => {
            const t = Date.now();
            let next = createMission(state, m, t);
            if (friendIds.length) next = sendChallenges(next, m.id, friendIds, `Try my new mission: ${m.title}!`, t);
            setState(next);
            setCreating(false);
            setTab("missions");
            setOpenId(m.id);
            toast(`Mission created! +20 XP${friendIds.length ? ` · challenged ${friendIds.length} friend${friendIds.length > 1 ? "s" : ""}` : ""}`);
          }}
        />
      )}
      {challengeOpen && (
        <ChallengeModal
          state={state}
          missionId={challengeFor}
          onClose={() => setChallengeOpen(false)}
          onSend={(mid, ids, msg) => {
            setState(sendChallenges(state, mid, ids, msg || "Race you!", Date.now()));
            setChallengeOpen(false);
            setTab("challenges");
            toast(`Challenge sent to ${ids.map((i) => userById(i)?.name.split(" ")[0]).join(", ")}`);
          }}
        />
      )}
      {celebrate && celebMission && (
        <Celebration
          m={celebMission}
          state={state}
          me={me}
          levelBefore={celebrate.levelBefore}
          xpEarned={celebMission.xp}
          winBonus={state.history.filter((h) => h.kind === "challenge" && h.missionId === celebMission.id).reduce((a, h) => a + h.xp, 0)}
          shared={state.shared.includes(celebMission.id)}
          onShare={() => share(celebMission.id)}
          onClose={() => setCelebrate(null)}
          toast={toast}
        />
      )}
    </div>
  );
}

