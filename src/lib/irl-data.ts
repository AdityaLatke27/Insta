// Instagram IRL: City Missions. All data here is DEMO data (Pune). Progress lives in localStorage only.
import { PLACES, hash } from "./atlas-data";

export type Difficulty = "Easy" | "Medium" | "Hard";

export type Objective = {
  id: string;
  title: string;
  hint: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  photo: string;
};

export type Mission = {
  id: string;
  title: string;
  tagline: string;
  description: string;
  difficulty: Difficulty;
  xp: number;
  area: string;
  image: string;
  accent: [string, string];
  emoji: string;
  est: string;
  squad?: boolean;
  custom?: boolean;
  objectives: Objective[];
};

export type HistoryEntry = {
  key: string;
  ts: number;
  kind: "objective" | "mission" | "daily" | "challenge" | "create";
  text: string;
  xp: number;
  missionId?: string;
};

export type Challenge = {
  id: string;
  direction: "in" | "out";
  friendId: string;
  missionId: string;
  message: string;
  ts: number;
  status: "pending" | "accepted" | "declined" | "won";
};

export type IrlState = {
  v: 1;
  started: Record<string, number>;
  done: Record<string, string[]>;
  completed: Record<string, number>;
  history: HistoryEntry[];
  custom: Mission[];
  challenges: Challenge[];
  shared: string[];
};

export type DemoUser = { id: string; username: string; name: string; avatar: string; xp: number; missions: number; friend: boolean };

export const DEMO_USERS: DemoUser[] = [
  { id: "isha", username: "isha.explores", name: "Isha Patil", avatar: "https://i.pravatar.cc/150?img=5", xp: 2310, missions: 9, friend: false },
  { id: "rhea", username: "rhea.k", name: "Rhea Kulkarni", avatar: "https://i.pravatar.cc/150?img=47", xp: 1820, missions: 7, friend: true },
  { id: "arjun", username: "arjun_m", name: "Arjun Mehta", avatar: "https://i.pravatar.cc/150?img=12", xp: 1540, missions: 6, friend: true },
  { id: "meera", username: "meera.joshi", name: "Meera Joshi", avatar: "https://i.pravatar.cc/150?img=32", xp: 1295, missions: 5, friend: true },
  { id: "sana", username: "sana.khan", name: "Sana Khan", avatar: "https://i.pravatar.cc/150?img=44", xp: 1105, missions: 4, friend: false },
  { id: "kabir", username: "kabir.shah", name: "Kabir Shah", avatar: "https://i.pravatar.cc/150?img=15", xp: 960, missions: 4, friend: true },
  { id: "dev", username: "dev.nair", name: "Dev Nair", avatar: "https://i.pravatar.cc/150?img=68", xp: 740, missions: 3, friend: true },
  { id: "tara", username: "tara.iyer", name: "Tara Iyer", avatar: "https://i.pravatar.cc/150?img=25", xp: 520, missions: 2, friend: false },
];

export const userById = (id: string) => DEMO_USERS.find((u) => u.id === id);

const pic = (seed: string, w = 900, h = 1100) => `https://picsum.photos/seed/irl-${seed}/${w}/${h}`;

function objective(missionId: string, i: number, placeId: string, title: string, hint: string): Objective {
  const p = PLACES.find((x) => x.id === placeId)!;
  return { id: `${missionId}-${i + 1}`, title, hint, name: p.name, area: p.area, lat: p.lat, lng: p.lng, photo: p.photo };
}

function mission(m: Omit<Mission, "objectives">, stops: [string, string, string][]): Mission {
  return { ...m, objectives: stops.map(([placeId, title, hint], i) => objective(m.id, i, placeId, title, hint)) };
}

export const MISSIONS: Mission[] = [
  mission(
    { id: "cafe-hopper", title: "Café Hopper", tagline: "Four cafés. One caffeine-fuelled afternoon.", description: "Pune runs on chai and filter coffee. Hop through four of the city's best cafés, order something at each one and post the tour. Bonus points for strangers' dog sightings.", difficulty: "Easy", xp: 300, area: "Deccan to Kalyani Nagar", image: pic("cafe"), accent: ["#f59e0b", "#ef4444"], emoji: "☕", est: "3 hrs" },
    [
      ["goodluck", "Bun maska at Café Goodluck", "Order the bun maska and a cutting chai."],
      ["vohuman", "Mawa cake at Vohuman Café", "Share a slice with someone."],
      ["german-bakery", "Garden table at German Bakery", "Grab an outdoor table and snap your cup."],
      ["blue-tokai", "Cold brew at Blue Tokai", "Finish with a cold brew and post your tour."],
    ],
  ),
  mission(
    { id: "golden-hour", title: "Golden Hour", tagline: "Chase the light across three viewpoints.", description: "The best hour of the day, three very different backdrops. Start at the lake, climb for the view and end where the old walls glow orange.", difficulty: "Medium", xp: 250, area: "Pashan, Kothrud, Kasba Peth", image: pic("golden"), accent: ["#fb923c", "#db2777"], emoji: "🌇", est: "3 hrs" },
    [
      ["pashan-lake", "Arrive at Pashan Lake early", "Get there 45 minutes before sunset."],
      ["vetal", "Climb Vetal Tekdi", "Walk up for the city view."],
      ["shaniwar-wada", "Catch the walls at Shaniwar Wada", "Photograph the stone in evening light."],
    ],
  ),
  mission(
    { id: "food-explorer", title: "Food Explorer", tagline: "Eat your way across Pune.", description: "From a regional thali to a late-night bite. Try one signature dish at each stop and rank them in your story.", difficulty: "Medium", xp: 350, area: "Baner to Koregaon Park", image: pic("food"), accent: ["#ef4444", "#f59e0b"], emoji: "🍜", est: "4 hrs" },
    [
      ["bhoomi", "Regional thali at The Bhoomi Kitchen", "Ask what's seasonal."],
      ["goodluck", "Irani chai pit stop", "Order something you haven't had before."],
      ["german-bakery", "Dessert at German Bakery", "Pick the item the server recommends."],
      ["high-spirits", "Late bite at High Spirits", "Stay for one live song."],
    ],
  ),
  mission(
    { id: "hidden-gems", title: "Hidden Gems", tagline: "Four quiet spots most people skip.", description: "Skip the crowds. Four calm corners of Pune that locals love: a Japanese garden, a palace lawn, an early temple aarti and a hill walk.", difficulty: "Hard", xp: 450, area: "Across Pune", image: pic("gems"), accent: ["#10b981", "#0ea5e9"], emoji: "💎", est: "5 hrs" },
    [
      ["okayama", "Wander the Okayama Friendship Garden", "Find the quietest bench."],
      ["aga-khan", "Lawns at Aga Khan Palace", "Walk the full arched corridor."],
      ["dagdusheth", "Morning aarti at Dagdusheth", "Go early and watch the crowd arrive."],
      ["vetal", "Hilltop reset at Vetal Tekdi", "Take a photo with no one in it."],
    ],
  ),
  mission(
    { id: "squad-adventure", title: "Squad Adventure", tagline: "Five stops. Bring your whole crew.", description: "The big one. Take at least two friends on a full-day route from a fort at sunrise to live music at night. Every checkpoint needs a group photo.", difficulty: "Hard", xp: 600, area: "Sinhagad to Koregaon Park", image: pic("squad"), accent: ["#8b5cf6", "#ec4899"], emoji: "🎒", est: "Full day", squad: true },
    [
      ["sinhagad", "Sunrise at Sinhagad Fort", "Group photo at the top."],
      ["okayama", "Picnic at Okayama Garden", "Everyone brings one snack."],
      ["dagdusheth", "Visit Dagdusheth Ganpati", "Squad selfie outside."],
      ["shaniwar-wada", "Walk Shaniwar Wada", "Pose in the gate."],
      ["high-spirits", "Live music at High Spirits", "End the day with a song request."],
    ],
  ),
  mission(
    { id: "old-pune", title: "Old Pune Walk", tagline: "Three landmarks, 300 years of history.", description: "A short walk through the Peshwa-era heart of the city. Perfect for a lazy weekend morning.", difficulty: "Easy", xp: 200, area: "Peth area", image: pic("oldpune"), accent: ["#a16207", "#7c3aed"], emoji: "🏯", est: "2 hrs" },
    [
      ["shaniwar-wada", "Enter through Delhi Darwaza", "Take a photo under the gate."],
      ["dagdusheth", "Pay respects at Dagdusheth", "Try the famous modak."],
      ["aga-khan", "Finish at Aga Khan Palace", "Sit on the lawn for ten minutes."],
    ],
  ),
];

// ---------- levels, badges, daily challenges ----------

export const LEVELS = [
  { level: 1, title: "Newcomer", at: 0 },
  { level: 2, title: "Explorer", at: 150 },
  { level: 3, title: "Wanderer", at: 400 },
  { level: 4, title: "Pathfinder", at: 800 },
  { level: 5, title: "Trailblazer", at: 1400 },
  { level: 6, title: "City Legend", at: 2200 },
];

export function levelInfo(xp: number) {
  let idx = 0;
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].at) idx = i;
  const last = idx === LEVELS.length - 1;
  const cur = LEVELS[idx];
  const level = last ? cur.level + Math.floor((xp - cur.at) / 1000) : cur.level;
  const from = last ? cur.at + (level - cur.level) * 1000 : cur.at;
  const to = last ? from + 1000 : LEVELS[idx + 1].at;
  return { level, title: last && level > cur.level ? "Legend" : cur.title, from, to, into: xp - from, span: to - from, pct: Math.min(100, Math.round(((xp - from) / (to - from)) * 100)) };
}

export type Summary = { xp: number; objectives: number; missions: number; level: number; streak: number; created: number; sent: number; wins: number; dailies: number };

export const MILESTONES: { id: string; name: string; emoji: string; desc: string; test: (s: Summary) => boolean }[] = [
  { id: "first-step", name: "First Step", emoji: "👣", desc: "Check in at your first stop", test: (s) => s.objectives >= 1 },
  { id: "five-stops", name: "Five Stops", emoji: "📍", desc: "Check in at 5 stops", test: (s) => s.objectives >= 5 },
  { id: "first-mission", name: "Mission Control", emoji: "🏁", desc: "Complete your first mission", test: (s) => s.missions >= 1 },
  { id: "triple", name: "Hat Trick", emoji: "🎩", desc: "Complete 3 missions", test: (s) => s.missions >= 3 },
  { id: "streak-3", name: "On Fire", emoji: "🔥", desc: "3-day daily challenge streak", test: (s) => s.streak >= 3 },
  { id: "level-3", name: "Wanderer", emoji: "🧭", desc: "Reach level 3", test: (s) => s.level >= 3 },
  { id: "creator", name: "Trailmaker", emoji: "🗺️", desc: "Create a custom mission", test: (s) => s.created >= 1 },
  { id: "challenger", name: "Challenger", emoji: "⚔️", desc: "Challenge a friend", test: (s) => s.sent >= 1 },
  { id: "winner", name: "Friendly Rival", emoji: "🏆", desc: "Win a friend challenge", test: (s) => s.wins >= 1 },
];

export const MISSION_BADGE = (m: Mission) => ({ id: `badge-${m.id}`, name: m.title, emoji: m.emoji });

export type Daily = { id: string; title: string; desc: string; xp: number; emoji: string };
const DAILIES: Daily[] = [
  { id: "sunrise", title: "Sunrise stroll", desc: "Step outside for a walk before 9am.", xp: 20, emoji: "🌅" },
  { id: "new-cafe", title: "Try a new café", desc: "Visit a café you've never been to.", xp: 30, emoji: "☕" },
  { id: "street-photo", title: "Street photo", desc: "Snap one photo of something ordinary that looks great.", xp: 20, emoji: "📸" },
  { id: "steps", title: "5,000 steps", desc: "Hit 5,000 steps without taking the bike.", xp: 25, emoji: "👟" },
  { id: "local-shop", title: "Shop local", desc: "Buy something from a small neighbourhood shop.", xp: 20, emoji: "🛍️" },
  { id: "new-dish", title: "New dish", desc: "Eat something you've never tried before.", xp: 30, emoji: "🍛" },
  { id: "art", title: "Find street art", desc: "Spot a mural or installation and tag the spot.", xp: 25, emoji: "🎨" },
  { id: "park", title: "Park time", desc: "Spend 20 minutes in a park or garden.", xp: 20, emoji: "🌳" },
  { id: "route", title: "Take a new route", desc: "Go home a different way today.", xp: 15, emoji: "🛣️" },
  { id: "tag", title: "Tag a friend", desc: "Check in somewhere and tag a friend.", xp: 25, emoji: "🏷️" },
];

export const DAILY_BONUS = 30;
export const WIN_BONUS = 50;
export const CREATE_BONUS = 20;

export function dateKey(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function dailiesFor(key: string): Daily[] {
  const h = hash("daily", key);
  const picks: number[] = [];
  for (let i = 0; picks.length < 3; i++) {
    const idx = (h + i * 3 + (i > 0 ? 1 : 0)) % DAILIES.length;
    if (!picks.includes(idx)) picks.push(idx);
  }
  return picks.map((i) => DAILIES[i]);
}

// ---------- state + pure transitions ----------

export const STORAGE_KEY = "irl:v1";

export function initialState(now: number): IrlState {
  return {
    v: 1,
    started: {},
    done: {},
    completed: {},
    history: [],
    custom: [],
    shared: [],
    challenges: [
      { id: "seed-rhea", direction: "in", friendId: "rhea", missionId: "golden-hour", message: "Beat my sunset run! I did it in 2h 10m 🌇", ts: now - 3 * 3600_000, status: "pending" },
      { id: "seed-arjun", direction: "in", friendId: "arjun", missionId: "cafe-hopper", message: "Loser buys the next cold coffee ☕", ts: now - 26 * 3600_000, status: "pending" },
    ],
  };
}

export function loadState(now: number): IrlState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as IrlState;
      if (s?.v === 1) return s;
    }
  } catch {}
  return initialState(now);
}

export const allMissions = (s: IrlState) => [...s.custom, ...MISSIONS];
export const missionById = (s: IrlState, id: string) => allMissions(s).find((m) => m.id === id);

export const objXp = (m: Mission) => Math.round((m.xp * 0.4) / m.objectives.length);
export const completionBonus = (m: Mission) => m.xp - objXp(m) * m.objectives.length;
export const totalXp = (s: IrlState) => s.history.reduce((a, h) => a + h.xp, 0);

export function progress(s: IrlState, m: Mission) {
  const done = (s.done[m.id] ?? []).filter((id) => m.objectives.some((o) => o.id === id)).length;
  const total = m.objectives.length;
  const status: "new" | "active" | "completed" = s.completed[m.id] ? "completed" : s.started[m.id] ? "active" : "new";
  return { done, total, pct: Math.round((done / total) * 100), status };
}

export function streakOf(s: IrlState, now: number) {
  const days = new Set(s.history.filter((h) => h.kind === "daily").map((h) => h.key.split(":")[1]));
  let streak = 0;
  const d = new Date(now);
  if (!days.has(dateKey(d.getTime()))) d.setDate(d.getDate() - 1);
  while (days.has(dateKey(d.getTime()))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function summarize(s: IrlState, now: number): Summary {
  const xp = totalXp(s);
  return {
    xp,
    objectives: s.history.filter((h) => h.kind === "objective").length,
    missions: Object.keys(s.completed).length,
    level: levelInfo(xp).level,
    streak: streakOf(s, now),
    created: s.custom.length,
    sent: s.challenges.filter((c) => c.direction === "out").length,
    wins: s.challenges.filter((c) => c.status === "won").length,
    dailies: s.history.filter((h) => h.kind === "daily" && !h.key.endsWith(":all")).length,
  };
}

export function earnedBadges(s: IrlState, now: number) {
  const sum = summarize(s, now);
  const missionBadges = allMissions(s)
    .filter((m) => s.completed[m.id])
    .map((m) => ({ ...MISSION_BADGE(m), at: s.completed[m.id], desc: `Completed ${m.title}`, kind: "mission" as const }));
  const milestones = MILESTONES.filter((b) => b.test(sum)).map((b) => ({ id: b.id, name: b.name, emoji: b.emoji, at: 0, desc: b.desc, kind: "milestone" as const }));
  return [...missionBadges, ...milestones];
}

export function startMission(s: IrlState, id: string, now: number): IrlState {
  if (s.started[id] || s.completed[id]) return s;
  return { ...s, started: { ...s.started, [id]: now } };
}

export function toggleObjective(s: IrlState, m: Mission, objId: string, now: number) {
  if (s.completed[m.id] || !s.started[m.id]) return { state: s, justCompleted: false };
  const key = `obj:${objId}`;
  const cur = s.done[m.id] ?? [];
  const o = m.objectives.find((x) => x.id === objId);
  if (!o) return { state: s, justCompleted: false };
  if (cur.includes(objId)) {
    return { state: { ...s, done: { ...s.done, [m.id]: cur.filter((x) => x !== objId) }, history: s.history.filter((h) => h.key !== key) }, justCompleted: false };
  }
  const nextDone = [...cur, objId];
  let next: IrlState = {
    ...s,
    done: { ...s.done, [m.id]: nextDone },
    history: [{ key, ts: now, kind: "objective", text: `Checked in: ${o.name}`, xp: objXp(m), missionId: m.id }, ...s.history],
  };
  const finished = nextDone.length === m.objectives.length;
  if (finished) {
    const wins = s.challenges.filter((c) => c.direction === "in" && c.missionId === m.id && c.status === "accepted");
    next = {
      ...next,
      completed: { ...next.completed, [m.id]: now },
      challenges: next.challenges.map((c) => (wins.includes(c) ? { ...c, status: "won" as const } : c)),
      history: [
        ...wins.map((c): HistoryEntry => ({ key: `challenge:${c.id}`, ts: now, kind: "challenge", text: `Won ${userById(c.friendId)?.name.split(" ")[0] ?? "a friend"}'s challenge`, xp: WIN_BONUS, missionId: m.id })),
        { key: `mission:${m.id}`, ts: now, kind: "mission", text: `Completed ${m.title}`, xp: completionBonus(m), missionId: m.id },
        ...next.history,
      ],
    };
  }
  return { state: next, justCompleted: finished };
}

export function completeDaily(s: IrlState, day: string, d: Daily, all: Daily[], now: number): IrlState {
  const key = `daily:${day}:${d.id}`;
  if (s.history.some((h) => h.key === key)) return s;
  const history = [{ key, ts: now, kind: "daily" as const, text: `Daily: ${d.title}`, xp: d.xp }, ...s.history];
  const allDone = all.every((x) => history.some((h) => h.key === `daily:${day}:${x.id}`));
  if (allDone && !history.some((h) => h.key === `daily:${day}:all`)) history.unshift({ key: `daily:${day}:all`, ts: now, kind: "daily", text: "Daily sweep bonus", xp: DAILY_BONUS });
  return { ...s, history };
}

export function difficultyXp(d: Difficulty, stops: number) {
  return (d === "Easy" ? 40 : d === "Medium" ? 60 : 90) * stops;
}

export function createMission(s: IrlState, m: Mission, now: number): IrlState {
  return { ...s, custom: [m, ...s.custom], history: [{ key: `create:${m.id}`, ts: now, kind: "create", text: `Created mission: ${m.title}`, xp: CREATE_BONUS, missionId: m.id }, ...s.history] };
}

function omit<T>(obj: Record<string, T>, key: string) {
  return Object.fromEntries(Object.entries(obj).filter(([k]) => k !== key));
}

export function deleteMission(s: IrlState, id: string): IrlState {
  return {
    ...s,
    custom: s.custom.filter((m) => m.id !== id),
    started: omit(s.started, id),
    done: omit(s.done, id),
    completed: omit(s.completed, id),
    history: s.history.filter((h) => h.missionId !== id),
    challenges: s.challenges.filter((c) => c.missionId !== id),
    shared: s.shared.filter((x) => x !== id),
  };
}

export function sendChallenges(s: IrlState, missionId: string, friendIds: string[], message: string, now: number): IrlState {
  const fresh: Challenge[] = friendIds.map((f, i) => ({ id: `out-${now}-${i}`, direction: "out", friendId: f, missionId, message, ts: now, status: "pending" }));
  return { ...s, challenges: [...fresh, ...s.challenges] };
}

export function respondChallenge(s: IrlState, id: string, accept: boolean, now: number): IrlState {
  const c = s.challenges.find((x) => x.id === id);
  if (!c) return s;
  let next: IrlState = { ...s, challenges: s.challenges.map((x) => (x.id === id ? { ...x, status: accept ? "accepted" : "declined" } : x)) };
  if (accept && !s.started[c.missionId] && !s.completed[c.missionId]) next = startMission(next, c.missionId, now);
  return next;
}

/** Simulated state of a challenge you sent, based only on elapsed time (demo). */
export function outgoingStatus(c: Challenge, m: Mission | undefined, now: number) {
  const mins = (now - c.ts) / 60000;
  const total = m?.objectives.length ?? 3;
  if (mins < 1) return { label: "Sent", stops: 0, total, finished: false };
  const stops = Math.min(total, Math.floor((mins - 1) / 2) + 1 + (hash(c.id) % 2 ? 0 : 0));
  return { label: stops >= total ? "Finished" : "In progress", stops, total, finished: stops >= total };
}

export function leaderboard(s: IrlState, me: { name: string; avatar: string | null; username: string }, now: number) {
  const xp = totalXp(s);
  const mine = { id: "me", username: me.username, name: "You", avatar: me.avatar ?? "", xp, missions: Object.keys(s.completed).length, friend: true, me: true as const };
  return [...DEMO_USERS.map((u) => ({ ...u, me: false as const })), mine].sort((a, b) => b.xp - a.xp || (a.me ? -1 : 1)).map((u, i) => ({ ...u, rank: i + 1, level: levelInfo(u.xp).level, now }));
}
