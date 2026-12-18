# Insta

Instagram-style social app (feed, stories, reels, explore, profiles, DMs, notifications), built with Next.js + React + Tailwind.

Step 1 of our challenge: this is the baseline front end, copied from
[AhmadZHassouneh/instagram-clone](https://github.com/AhmadZHassouneh/instagram-clone) (unrelated bank-statement tooling removed).
That repo has no license file, so ask its author before publishing or entering this anywhere as your own work.
New features are added on top in later commits.

## New: Atlas (`/atlas`)

A map-first discovery tab, default city Pune: friends' live-ish locations, places ranked from your friends' visits and the cafés you go to,
concerts by artists you follow, city events, a "Flex a location" check-in (friends / close friends / public, optional live sharing),
saved places, Memories log and a Friends tab with meet-up pings. Data is sample data in `src/lib/atlas-data.ts` (edit photos/places there).
Needs internet for the map tiles and photos.

## New: Instagram IRL, City Missions (`/irl`)

Location-based challenges for Pune: 6 seeded missions (Café Hopper, Golden Hour, Food Explorer, Hidden Gems, Squad Adventure, Old Pune Walk) with
stops on a map, objectives you check off, XP, levels, badges and achievement history. Also daily challenges with streaks, friend challenges
(accept, race, win a bonus), a leaderboard, custom mission creation and a share-to-story completion screen.
Everything is demo data and progress is stored in the browser's localStorage (`irl:v1`); the "Reset demo" button clears it. Code: `src/lib/irl-data.ts`, `src/components/irl/`.

## Run it

```bash
npm install
npm run seed   # demo users, posts, reels, stories, chats
npm run dev    # http://localhost:3000
```

Demo login: `demo` / `password123`. Needs internet for the Google Fonts and some seeded demo media.
