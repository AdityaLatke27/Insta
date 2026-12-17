// Sample data and helpers for the Atlas page. Everything here is demo data for Pune:
// swap the `photo` URLs or add entries to PLACES / EVENTS to change what Atlas shows.

export const PUNE = { name: "Pune", lat: 18.5204, lng: 73.8567 };

export type PlaceCategory = "cafe" | "food" | "landmark" | "nature" | "nightlife";

export type Place = {
  id: string;
  name: string;
  category: PlaceCategory;
  area: string;
  lat: number;
  lng: number;
  rating: number;
  reviews: string;
  photo: string;
  gallery: string[];
  blurb: string;
  vibe: string;
};

export type AtlasEvent = {
  id: string;
  kind: "concert" | "event";
  title: string;
  venue: string;
  lat: number;
  lng: number;
  /** Days from today when it starts, and how many days it runs. */
  startInDays: number;
  durationDays: number;
  hour: number;
  photo: string;
  artist?: string;
  friendsInterested: number;
  blurb: string;
};

export type Friend = {
  id: number;
  username: string;
  name: string;
  avatar: string | null;
  lat: number;
  lng: number;
  placeId: string;
  agoMinutes: number;
};

export type Checkin = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  placeId: string | null;
  caption: string;
  audience: "friends" | "close" | "public";
  live: boolean;
  at: number;
  photo: string;
};

const pic = (seed: string, w = 800, h = 600) => `https://picsum.photos/seed/atlas-${seed}/${w}/${h}`;
const gallery = (seed: string) => [1, 2, 3].map((i) => pic(`${seed}-${i}`, 500, 500));

export const CATEGORY_LABEL: Record<PlaceCategory, string> = {
  cafe: "Café",
  food: "Restaurant",
  landmark: "Landmark",
  nature: "Outdoors",
  nightlife: "Live music & nightlife",
};

export const CATEGORY_ICON: Record<PlaceCategory, string> = {
  cafe: "☕",
  food: "🍽️",
  landmark: "🏯",
  nature: "🌿",
  nightlife: "🎶",
};

export const PLACES: Place[] = [
  { id: "blue-tokai", name: "Blue Tokai Coffee Roasters", category: "cafe", area: "Kalyani Nagar", lat: 18.5463, lng: 73.9027, rating: 4.7, reviews: "2.1k", photo: pic("bluetokai"), gallery: gallery("bluetokai"), blurb: "Aesthetic coffee, great vibes!", vibe: "Specialty coffee · work-friendly" },
  { id: "goodluck", name: "Café Goodluck", category: "cafe", area: "Deccan Gymkhana", lat: 18.5173, lng: 73.8408, rating: 4.4, reviews: "9.8k", photo: pic("goodluck"), gallery: gallery("goodluck"), blurb: "Old-school Irani café. Bun maska and chai, always.", vibe: "Classic · budget-friendly" },
  { id: "vohuman", name: "Vohuman Café", category: "cafe", area: "Camp", lat: 18.5167, lng: 73.8789, rating: 4.3, reviews: "3.4k", photo: pic("vohuman"), gallery: gallery("vohuman"), blurb: "A Camp classic with the best mawa cake.", vibe: "Heritage · slow mornings" },
  { id: "german-bakery", name: "German Bakery", category: "cafe", area: "Koregaon Park", lat: 18.5362, lng: 73.8932, rating: 4.2, reviews: "6.5k", photo: pic("germanbakery"), gallery: gallery("germanbakery"), blurb: "Garden seating, baked goods and a KP institution.", vibe: "Garden · brunch" },
  { id: "kopa", name: "Kopa Café", category: "cafe", area: "Koregaon Park", lat: 18.5421, lng: 73.8978, rating: 4.5, reviews: "1.2k", photo: pic("kopa"), gallery: gallery("kopa"), blurb: "Green courtyard, filter coffee and good playlists.", vibe: "Quiet · photogenic" },
  { id: "bhoomi", name: "The Bhoomi Kitchen", category: "food", area: "Baner", lat: 18.559, lng: 73.7868, rating: 4.6, reviews: "2.7k", photo: pic("bhoomi"), gallery: gallery("bhoomi"), blurb: "Farm-to-table thalis and slow Sunday lunches.", vibe: "Local · family-style" },
  { id: "high-spirits", name: "High Spirits Café", category: "nightlife", area: "Koregaon Park", lat: 18.5395, lng: 73.894, rating: 4.4, reviews: "8.9k", photo: pic("highspirits"), gallery: gallery("highspirits"), blurb: "Live gigs most nights, loud and fun.", vibe: "Live music · late night" },
  { id: "shaniwar-wada", name: "Shaniwar Wada", category: "landmark", area: "Kasba Peth", lat: 18.5195, lng: 73.8553, rating: 4.5, reviews: "41k", photo: pic("shaniwarwada"), gallery: gallery("shaniwarwada"), blurb: "Peshwa-era fortification, best near sunset.", vibe: "History · evening light show" },
  { id: "aga-khan", name: "Aga Khan Palace", category: "landmark", area: "Yerwada", lat: 18.5524, lng: 73.9013, rating: 4.6, reviews: "18k", photo: pic("agakhan"), gallery: gallery("agakhan"), blurb: "Lawns, arches and a quiet afternoon.", vibe: "Calm · heritage" },
  { id: "sinhagad", name: "Sinhagad Fort", category: "nature", area: "Sinhagad", lat: 18.3663, lng: 73.7559, rating: 4.6, reviews: "52k", photo: pic("sinhagad"), gallery: gallery("sinhagad"), blurb: "Sunrise trek, kanda bhaji and a great view.", vibe: "Trek · sunrise" },
  { id: "pashan-lake", name: "Pashan Lake", category: "nature", area: "Pashan", lat: 18.5382, lng: 73.7967, rating: 4.3, reviews: "7.1k", photo: pic("pashanlake"), gallery: gallery("pashanlake"), blurb: "Birds, boats and golden-hour walks.", vibe: "Sunset · birdwatching" },
  { id: "okayama", name: "Pune-Okayama Friendship Garden", category: "nature", area: "Sinhagad Road", lat: 18.4968, lng: 73.8416, rating: 4.4, reviews: "11k", photo: pic("okayama"), gallery: gallery("okayama"), blurb: "Japanese-style garden for slow evenings.", vibe: "Peaceful · picnic" },
  { id: "vetal", name: "Vetal Tekdi", category: "nature", area: "Kothrud", lat: 18.5233, lng: 73.8101, rating: 4.5, reviews: "5.6k", photo: pic("vetaltekdi"), gallery: gallery("vetaltekdi"), blurb: "Morning hill walk right inside the city.", vibe: "Fitness · views" },
  { id: "dagdusheth", name: "Dagdusheth Ganpati Temple", category: "landmark", area: "Budhwar Peth", lat: 18.5164, lng: 73.8561, rating: 4.8, reviews: "63k", photo: pic("dagdusheth"), gallery: gallery("dagdusheth"), blurb: "One of Pune's most loved temples.", vibe: "Spiritual · festive" },
];

export const EVENTS: AtlasEvent[] = [
  { id: "ev-arctic", kind: "concert", title: "Arctic Monkeys Live Pune", venue: "Phoenix Marketcity", lat: 18.5622, lng: 73.9167, startInDays: 6, durationDays: 1, hour: 19, photo: pic("concert1"), artist: "Arctic Monkeys", friendsInterested: 3, blurb: "Big stadium-style night for an artist you follow." },
  { id: "ev-acoustic", kind: "concert", title: "Acoustic Evenings: Anuv Jain", venue: "Shiv Chhatrapati Sports Complex, Balewadi", lat: 18.5769, lng: 73.7667, startInDays: 13, durationDays: 1, hour: 18, photo: pic("concert2"), artist: "Anuv Jain", friendsInterested: 5, blurb: "An open-air acoustic set. Bring a jacket." },
  { id: "ev-indie", kind: "concert", title: "Indie Night at High Spirits", venue: "High Spirits Café, Koregaon Park", lat: 18.5395, lng: 73.894, startInDays: 2, durationDays: 1, hour: 21, photo: pic("concert3"), artist: "Local indie bands", friendsInterested: 2, blurb: "Three local bands, no cover before 9." },
  { id: "ev-film", kind: "event", title: "Pune International Film Festival", venue: "Kothrud", lat: 18.5074, lng: 73.8077, startInDays: 4, durationDays: 8, hour: 10, photo: pic("event1"), friendsInterested: 4, blurb: "Screenings, panels and filmmaker Q&As." },
  { id: "ev-food", kind: "event", title: "Food Carnival", venue: "Amanora Mall, Hadapsar", lat: 18.5183, lng: 73.9335, startInDays: 9, durationDays: 3, hour: 12, photo: pic("event2"), friendsInterested: 6, blurb: "Street food from across the city in one place." },
  { id: "ev-tech", kind: "event", title: "TechVerse Expo", venue: "Hinjewadi", lat: 18.5912, lng: 73.7389, startInDays: 16, durationDays: 3, hour: 10, photo: pic("event3"), friendsInterested: 1, blurb: "Demos, hackathons and campus recruiters." },
  { id: "ev-walk", kind: "event", title: "Peshwa Heritage Walk", venue: "Shaniwar Wada gate", lat: 18.5198, lng: 73.8556, startInDays: 1, durationDays: 1, hour: 7, photo: pic("event4"), friendsInterested: 2, blurb: "A two-hour guided walk through old Pune." },
];

export const FOLLOWED_ARTISTS = ["Arctic Monkeys", "Anuv Jain", "Prateek Kuhad"];

/** Used when the logged-in account doesn't follow anyone yet. */
export const FALLBACK_FRIENDS: { id: number; username: string; name: string; avatar: string }[] = [
  { id: 9001, username: "rhea", name: "Rhea", avatar: "https://i.pravatar.cc/150?img=47" },
  { id: 9002, username: "arjun", name: "Arjun", avatar: "https://i.pravatar.cc/150?img=12" },
  { id: 9003, username: "meera", name: "Meera", avatar: "https://i.pravatar.cc/150?img=32" },
  { id: 9004, username: "kabir", name: "Kabir", avatar: "https://i.pravatar.cc/150?img=15" },
  { id: 9005, username: "isha", name: "Isha", avatar: "https://i.pravatar.cc/150?img=5" },
  { id: 9006, username: "dev", name: "Dev", avatar: "https://i.pravatar.cc/150?img=68" },
];

/** Small stable hash so the demo looks the same on every visit. */
export function hash(...parts: (string | number)[]) {
  let h = 2166136261;
  for (const c of parts.join("|")) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export function placeById(id: string) {
  return PLACES.find((p) => p.id === id);
}

/** Puts each friend at one of the places, with a little jitter so pins don't stack. */
export function placeFriends(people: { id: number; username: string; name: string; avatar: string | null }[]): Friend[] {
  return people.slice(0, 8).map((f) => {
    const place = PLACES[hash(f.id, "place") % PLACES.length];
    return {
      ...f,
      placeId: place.id,
      lat: place.lat + ((hash(f.id, "lat") % 100) - 50) / 20000,
      lng: place.lng + ((hash(f.id, "lng") % 100) - 50) / 20000,
      agoMinutes: 10 + (hash(f.id, "ago") % 600),
    };
  });
}

/** Which friends have been to a place (stable, about one in three). */
export function friendsAt(place: Place, friends: Friend[]) {
  const out = friends.filter((f) => f.placeId === place.id || hash(f.id, place.id) % 3 === 0);
  return out.length || !friends.length ? out : [friends[hash(place.id) % friends.length]];
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export function fmtKm(km: number) {
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

export function ago(ms: number) {
  const m = Math.max(1, Math.round(ms / 60000));
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}

export function eventStart(e: AtlasEvent, now: number) {
  const d = new Date(now);
  d.setDate(d.getDate() + e.startInDays);
  d.setHours(e.hour, 0, 0, 0);
  return d;
}

export function eventWhen(e: AtlasEvent, now: number) {
  const start = eventStart(e, now);
  const day = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  if (e.durationDays <= 1) return `${start.toLocaleDateString("en-IN", { weekday: "short" })}, ${day(start)} · ${start.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`;
  const end = new Date(start);
  end.setDate(end.getDate() + e.durationDays - 1);
  return `${day(start)} – ${day(end)}`;
}

export type Scored = { place: Place; km: number; friends: Friend[]; reason: string; match: number };

/** Ranks places from friends' visits, your taste (cafés) and distance. */
export function recommend(friends: Friend[], from: { lat: number; lng: number }, saved: Set<string>): Scored[] {
  return PLACES.map((place) => {
    const fr = friendsAt(place, friends);
    const km = distanceKm(from, place);
    const tasteCafe = place.category === "cafe";
    const score = fr.length * 3 + (tasteCafe ? 3 : 0) + place.rating + (km < 5 ? 2 : km < 12 ? 1 : 0) + (saved.has(place.id) ? 1 : 0);
    const reason =
      fr.length >= 3 ? `${fr.length} friends have been here` : fr.length >= 1 && place.reviews.includes("k") ? "Popular with your friends" : tasteCafe ? "Similar to cafés you go to" : km > 10 ? "You haven't explored nearby" : "Trending in Pune";
    return { place, km, friends: fr, reason, match: Math.max(62, Math.min(99, Math.round(score * 4.5 + 40))) };
  }).sort((a, b) => b.match - a.match);
}
