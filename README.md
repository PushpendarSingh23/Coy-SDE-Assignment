# Coy — Double-Blind Discover & Mutual Matching

A standalone, mobile-first, swipe-based dating discovery application built for the **Coy SDE Intern Assignment**. Designed around Coy's core privacy promise: **users never know who has liked them unless the interest is mutual.**

> **Demo Scope Notice:** Per the assignment specification, this application operates as a single-user demonstration (server-resolved `DEMO_USER_ID`, no external OTP/OAuth login) rather than a multi-tenant production dating platform.

- **Candidate:** Pushpendar Singh
- **GitHub Repository:** https://github.com/PushpendarSingh23/Coy-SDE-Assignment
- **Live Deployment URL:** _Pending Vercel deployment — will be updated immediately after production verification_

---

## Application Screenshots

| Desktop — Discover | Mobile — Discover | Match Celebration |
| --- | --- | --- |
| ![Desktop Discover](docs/screenshots/discover-desktop.png) | ![Mobile Discover](docs/screenshots/discover-mobile.png) | ![Match Celebration](docs/screenshots/match-celebration.png) |

| Desktop — Matches | Desktop — Blank Home Tab |
| --- | --- |
| ![Desktop Matches](docs/screenshots/matches-desktop.png) | ![Blank Home Tab](docs/screenshots/home-blank-desktop.png) |

---

## Assignment Objectives & Features

- **Three Navigation Destinations:**
  - **Home (`/home`):** Intentionally kept blank inside the common shell and navigation as required.
  - **Discover (`/` and `/discover`):** Default active tab with one profile card at a time, touch/mouse drag gestures, card rotation, live `LIKE` / `PASS` gesture stamps, snap-back on incomplete swipes, accessible buttons, and keyboard controls (`←` / `→`).
  - **Matches (`/matches`):** Responsive grid of confirmed mutual matches with photo, name, age, city, college, bio, interests, and match date (no pending-like counts, no admirers, and no chat UI).
- **42 Realistic Seeded Profiles:** Diverse fictional Indian adult profiles (ages 18–28) with locally stored illustrated SVG portraits (`public/avatars/`), zero external image dependencies, and fallback error handling.
- **Server-Only Double-Blind Matching:** Incoming likes are seeded privately on the server and never exposed to client bundles, hydration data, browser storage, feed responses, or non-match responses.
- **Atomic & Concurrency-Safe Persistence:** PostgreSQL row-level canonical pair locking + unique composite constraints guarantee duplicate swipes, rapid clicks, and simultaneous reciprocal likes never create duplicate records or overwrite decisions.

---

## Technology Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript
- **Styling & Motion:** Tailwind CSS v4, Framer Motion, Lucide React
- **Backend:** Next.js Route Handlers + Next.js 16 `proxy.ts` routing (`/feed`, `/swipe`, `/matches`)
- **Database & ORM:** Neon PostgreSQL (`@neondatabase/serverless`), Drizzle ORM, Drizzle Kit
- **Validation:** Zod
- **Testing:** Vitest + PGlite (isolated Postgres backend/integration tests), Playwright (desktop & mobile E2E)
- **Deployment:** Vercel + Neon PostgreSQL

---

## Architecture Diagram

```mermaid
flowchart LR
  Client["Next.js Client UI<br/>(Discover / Home / Matches)"]
  Proxy["Next.js proxy.ts<br/>(/feed, /swipe, /matches)"]
  API["Next.js Route Handlers<br/>(/api/feed, /api/swipe, /api/matches)"]
  Validation["Zod Schemas &<br/>Privacy Allowlist"]
  Service["Discovery Service<br/>(Canonical Locking + Transactions)"]
  DB[("Neon PostgreSQL<br/>(users, swipes, matches)")]

  Client -->|"fetch(..., no-store)"| API
  Client -.->|"Direct API aliases"| Proxy
  Proxy --> API
  API --> Validation
  Validation --> Service
  Service -->|"Parameterized Drizzle SQL"| DB
```

---

## Database Schema

Defined in [`src/db/schema.ts`](src/db/schema.ts) with SQL migrations in [`drizzle/0000_dear_millenium_guard.sql`](drizzle/0000_dear_millenium_guard.sql):

### `users`
- `id` (`text`, PK)
- `name` (`text`, not null)
- `age` (`integer`, not null, `CHECK (age >= 18)`)
- `photo_url` (`text`, not null)
- `bio` (`text`, not null)
- `city` (`text`, not null)
- `college` (`text`, nullable)
- `interests` (`text[]`, not null)
- `created_at` (`timestamptz`, not null)

### `swipes`
- `id` (`uuid`, PK)
- `swiper_id` (`text`, FK -> `users.id` ON DELETE CASCADE)
- `target_id` (`text`, FK -> `users.id` ON DELETE CASCADE)
- `direction` (`text`, `CHECK (direction IN ('like', 'pass'))`)
- `created_at` (`timestamptz`, not null)
- **Constraints:** `UNIQUE (swiper_id, target_id)`, `CHECK (swiper_id <> target_id)`

### `matches`
- `id` (`uuid`, PK)
- `user_one_id` (`text`, FK -> `users.id` ON DELETE CASCADE)
- `user_two_id` (`text`, FK -> `users.id` ON DELETE CASCADE)
- `created_at` (`timestamptz`, not null)
- **Constraints:** `UNIQUE (user_one_id, user_two_id)`, `CHECK (user_one_id < user_two_id)` (canonical ordering guarantees at most one match row per pair)

---

## API Documentation

Both `/api/*` and the assignment's root paths (`/feed`, `/swipe`, `/matches`) are supported via [`src/proxy.ts`](src/proxy.ts). Browser HTML/RSC requests to `/matches` render the Matches page; JSON/API requests to `/matches` route to `/api/matches`. All personalized responses return `Cache-Control: no-store`.

### `GET /feed` (or `GET /api/feed?limit=20`)
Returns unswiped public profiles excluding the logged-in user, ordered deterministically (`created_at ASC, id ASC`). Never includes incoming-like flags.

**Response `200 OK`:**
```json
{
  "profiles": [
    {
      "id": "profile-01",
      "name": "Ananya",
      "age": 22,
      "photoUrl": "/avatars/profile-01.svg",
      "bio": "Architecture final-year sketching cafés across Bandra...",
      "city": "Mumbai",
      "college": "Sir J.J. College of Architecture",
      "interests": ["Architecture", "Sketching", "Masala Chai"]
    }
  ],
  "remainingCount": 42
}
```

### `POST /swipe` (or `POST /api/swipe`)
Records a swipe (`like` or `pass`) inside a PostgreSQL transaction and checks mutual interest strictly on the server.

**Request:**
```json
{
  "profileId": "profile-02",
  "direction": "like"
}
```

**Response `200 OK` (Non-match or Pass):**
```json
{
  "success": true,
  "matched": false
}
```

**Response `200 OK` (Mutual Match):**
```json
{
  "success": true,
  "matched": true,
  "match": {
    "id": "4e1e6c22-...",
    "profile": {
      "id": "profile-02",
      "name": "Rhea",
      "age": 23,
      "photoUrl": "/avatars/profile-02.svg",
      "city": "Bengaluru",
      "college": "NID Bengaluru"
    }
  }
}
```

**Error Status Codes:**
- `400 Bad Request`: Malformed JSON, missing/invalid fields, invalid direction, or self-swipe
- `404 Not Found`: Target profile ID does not exist
- `409 Conflict`: Profile has already been swiped on (prevents overwriting decisions or duplicating swipes)
- `429 Too Many Requests`: Sliding-window rate limit exceeded

### `GET /matches` (or `GET /api/matches`)
Returns confirmed mutual matches for the logged-in user, sorted newest first (`created_at DESC`).

**Response `200 OK`:**
```json
{
  "matches": [
    {
      "id": "4e1e6c22-...",
      "matchedAt": "2026-11-28T18:30:00.000Z",
      "profile": {
        "id": "profile-02",
        "name": "Rhea",
        "age": 23,
        "photoUrl": "/avatars/profile-02.svg",
        "bio": "...",
        "city": "Bengaluru",
        "college": "NID Bengaluru",
        "interests": ["Bookstores", "UX Design", "Baking"]
      }
    }
  ]
}
```

---

## Matching Algorithm & Concurrency

Inside `recordSwipe()` ([`src/services/discovery.service.ts`](src/services/discovery.service.ts)):
1. Reject self-swipes (`userId === targetId`) immediately.
2. Compute canonical pair `[userOneId, userTwoId]` with `userOneId < userTwoId`.
3. Open a PostgreSQL transaction and acquire row locks on both `users` rows ordered by `id ASC` (`SELECT ... FOR UPDATE`). This serializes simultaneous reciprocal likes (`A -> B` and `B -> A`) and concurrent duplicate requests without deadlocks.
4. Insert into `swipes` with `ON CONFLICT DO NOTHING RETURNING id`. If nothing was inserted, throw `409 Conflict` without modifying the prior decision.
5. If `direction === 'pass'`, return `{ success: true, matched: false }` immediately **without querying incoming likes**.
6. If `direction === 'like'`, query `swipes` for `(swiper_id = targetId, target_id = userId, direction = 'like')`.
7. If found, insert into `matches` (`user_one_id`, `user_two_id`) with `ON CONFLICT DO NOTHING` and return `{ success: true, matched: true, match }`.

---

## Privacy Guarantees

- **Explicit Allowlist:** `toPublicProfile()` in [`src/lib/privacy.ts`](src/lib/privacy.ts) explicitly picks only public fields (`id`, `name`, `age`, `photoUrl`, `bio`, `city`, `college`, `interests`).
- **Zero Client Leakage:** Incoming-like records live exclusively in PostgreSQL `swipes`. No seed files are imported by client components; no admirer counts, badges, or flags exist in HTML, JS bundles, `localStorage`, or API responses.
- **No-Cache Headers:** All feed, swipe, and match endpoints set `Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate`.
- **No Debug/Reset Endpoints:** There is no public database reset or admirer inspection endpoint.
- **Private Runtime Seed Configuration:** Deployed incoming-like profile IDs are supplied via private `SEED_INCOMING_LIKER_IDS` runtime configuration outside source control.

---

## Local Setup & Development

### 1. Clone and install
```bash
git clone https://github.com/PushpendarSingh23/Coy-SDE-Assignment.git
cd Coy-SDE-Assignment
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Set:
- `DATABASE_URL`: Your Neon PostgreSQL connection string (for local isolated testing without Neon, you can run with `USE_PGLITE=true` instead).
- `DEMO_USER_ID=demo-user`
- `SEED_INCOMING_LIKER_IDS`: Comma-separated list of profile IDs that have liked the demo user (in non-production local development, `src/db/seed.ts` includes a local fallback if omitted; production requires `SEED_INCOMING_LIKER_IDS`).

### 3. Run migrations and seed
```bash
npm run db:migrate
npm run db:seed
```
> Both `db:migrate` and `db:seed` are idempotent and preserve existing swipe history and matches.

### 4. Start development server
```bash
npm run dev
```
Open `http://localhost:3000`.

---

## Testing & Quality Checks

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint
npm test            # Vitest backend, privacy, and concurrency suite (isolated in-memory PGlite)
npm run build       # Production Next.js build
npm run test:e2e    # Playwright desktop + mobile E2E suite (isolated .pglite-test)
```

---

## Deployment (Vercel + Neon)

1. Provision a Neon PostgreSQL database and copy its pooled/direct connection string.
2. Run `DATABASE_URL="..." npm run db:migrate` and `NODE_ENV=production DATABASE_URL="..." SEED_INCOMING_LIKER_IDS="..." npm run db:seed`.
3. Deploy to Vercel and configure `DATABASE_URL` and `DEMO_USER_ID` as encrypted environment variables (do **not** expose `SEED_INCOMING_LIKER_IDS` to `NEXT_PUBLIC_*`).
4. Verify `/`, `/home`, `/matches`, `/feed`, `/swipe`, and `/matches` (JSON) in production.

---

## Engineering Decisions & Trade-offs

- **Row-Level Canonical Locking (`SELECT ... FOR UPDATE`) over Serializable Isolation Retries:** Locking the two user rows in sorted ID order guarantees deadlock-free serialization for simultaneous reciprocal likes without requiring application-level retry loops for `40001` serialization errors.
- **Neon WebSocket `Pool` over Stateless HTTP Driver:** Chosen specifically so interactive Drizzle transactions (`db.transaction`) work cleanly end-to-end.
- **Dual-Path Routing via `src/proxy.ts`:** Allows `/matches` to serve the Next.js React page for browser navigations while seamlessly routing API clients calling `GET /matches` to `/api/matches`, alongside `/feed` and `/swipe`.
- **Local SVG Portrait Assets:** Eliminates broken external CDN links, rate limits, and licensing ambiguity while matching Coy's tactile illustrated aesthetic.

## Known Limitations

- Single-user demo identity (`DEMO_USER_ID`) configured server-side; multi-user authentication (OTP/sessions) is intentionally excluded per assignment scope.
- In-memory sliding-window rate limiter resets per serverless cold start; production multi-user scale would swap this for Redis/Upstash.
- Messaging/chat after matching is outside assignment scope.
