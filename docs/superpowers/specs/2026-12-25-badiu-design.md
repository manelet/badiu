# badiu: design

Status: **approved on 2026-12-25**. Items marked _(my call)_ were not requested; they can still be changed.

## Why

"Badiu" is the Badalona word for a patio. The app helps people look after the plants on their patio or in their garden with little effort, using weather data and AI. For now the users are the author and their friends. It is not a commercial product.

## Goals

- Sign up and sign in with email and password, Google, and Apple.
- Each user has any number of gardens. Each garden has any number of plants.
- A plant has a nickname, a scientific name, a full species sheet, and photos. One photo is the avatar.
- Add a plant manually or from a photo.
- Tell the user when to water each plant, from as many factors as are useful, and wait when rain is likely.
- Show current weather and the forecast for each garden.
- Recommend plants to plant now, for the location and the season.
- Tell the user when fruit can be harvested.
- Diagnose an unhealthy plant from photos and give solutions.

## Non-goals (for now)

Shared gardens, a web app, payments or advertisements, sensors and automatic irrigation, indoor plants, offline editing.

## What would make it a failure

- The watering advice is wrong or unexplained, so people stop trusting it. Every recommendation must show its reason.
- Adding a plant is slow. From photo to saved plant must take one confirmation.
- An unknown person uses the server and spends the AI budget.

## Constraints

- Expo SDK 58 (`~58.1.5`, React Native 0.88.2, React 19.3.0), TanStack Query 5, PocketBase 0.43.3.
- PocketBase is pre-1.0 and its documentation does not recommend it for critical production apps. This is acceptable for a private app. The version is pinned and backups run daily.
- Open-Meteo's free service is only for non-commercial apps without subscriptions or advertisements: under 10,000 calls a day, attribution required (CC BY 4.0).
- The server runs on the owner's Coolify, as one container with one persistent volume. Rolling updates are off, because two containers must not use the same SQLite files.
- API keys stay on the server. They are never in the app.
- Sign in with Apple and TestFlight need a paid Apple Developer account.

## Approaches

### Where the server logic runs

| Option | Trade-off |
|---|---|
| **A. PocketBase with JavaScript hooks (recommended)** | One process, one deployment, one language for the project. The hooks engine cannot run the Claude SDK, so Claude is called over plain HTTP. Checked on 2026-12-25 with a fake Claude server: it works with a 1.5 MB photo. |
| B. PocketBase extended in Go | Official Claude SDK and strong types. Adds a second language and a build step. |
| C. PocketBase plus a Node service | Official Claude SDK in TypeScript. Two services to deploy, secure, and keep in agreement. |

### How the watering advice is made

| Option | Trade-off |
|---|---|
| **A. Water-balance calculation; AI only supplies the species data (recommended)** | Same input gives the same answer, it can be tested, it can explain itself, and it has no AI cost per day. Needs calibration. |
| B. Ask the AI every day for each plant | Less code. Cost grows with every plant and day, answers vary, and errors are hard to find. |
| C. Fixed interval per species | Very simple. Ignores weather, which is the point of the app. |

### How a plant is identified from a photo

| Option | Trade-off |
|---|---|
| **A. Claude gives up to 3 candidates and the user confirms (recommended)** | One AI provider for identification, species sheets, and diagnosis. Can be wrong on similar species, so the user always confirms. |
| B. Pl@ntNet for identification, Claude for the rest | A specialised service. A second provider, key, and set of limits. Can be added later behind the same endpoint if accuracy is not good enough. |

## Architecture

```
 iOS / Android app (Expo)                 Server (one PocketBase process)
 ┌───────────────────────────┐            ┌───────────────────────────────────┐
 │ expo-router screens       │            │ collections + access rules        │
 │ TanStack Query            │── HTTPS ──▶│ /api/badiu/* routes (pb_hooks)    │──▶ Claude API
 │ PocketBase SDK            │            │ scheduled jobs (weather, watering)│──▶ Open-Meteo
 │ session in secure storage │◀── push ───│ photos, SQLite, daily backup      │──▶ Expo push
 └───────────────────────────┘            └───────────────────────────────────┘
```

- The app reads and writes gardens, plants, and photos directly through the PocketBase SDK. Access rules protect the data.
- Everything that needs a secret key or a calculation is a `/api/badiu/*` route or a scheduled job.
- Repository: one pnpm monorepo. `apps/mobile` (Expo) and `apps/server` (PocketBase) now, and later the marketing page and other services in `apps/`. Code that two of them share goes in `packages/`.

## Data model

`owner`, `garden`, `plant`, and `user` are relations with cascade delete.

| Collection | Fields | Phase |
|---|---|---|
| `users` | PocketBase defaults + `aiDailyLimit` (integer, 20 on creation) | 1 |
| `gardens` | `name` (required, max 80), `owner`, `latitude`, `longitude` (rounded to 2 decimals, about 1 km), `placeName`, `timezone` | 1 |
| `species` | `key` (unique: lowercase genus + epithet, plus a variety or subspecies), `scientificName`, `profile` (JSON, below) | 1 |
| `plants` | `garden`, `species` (optional), `nickname` (required, max 80), `scientificName` (max 120), `placement` (`ground` \| `pot`), `potLitres` (number), `sun` (`full` \| `partial` \| `shade`), `rainExposed` (bool), `plantedAt` (date), `notes` (max 2000), `avatar` (optional relation to `plant_photos`, no cascade) | 1 |
| `plant_photos` | `plant`, `image` (protected file, JPEG/PNG/WebP, max 5 MB, thumbs `200x200` and `800x0`), `takenAt` | 1 |
| `ai_usage` | `user`, `kind` (`identify` \| `species` \| `diagnose` \| `suggest`), `status` (`started` \| `ok` \| `failed`), `inputTokens`, `outputTokens` | 1 |
| `weather`, `waterings`, `watering_status`, `push_tokens` | defined in the phase 2 plan | 2 |
| `diagnoses` | defined in the phase 3 plan | 3 |
| `suggestions` | defined in the phase 4 plan | 4 |

**Species profile.** Created once per species by Claude, then shared by all users: `family`, `texts.ca`, `texts.es`, and `texts.en` (each with `commonName`, `description`, `careNotes`, `soil`), `waterNeed` (`low` \| `moderate` \| `high`), `droughtTolerant`, `sunNeed` (`full` \| `partial` \| `shade`), `minTempC`, `maxTempC`, `maxHeightCm`, `lifecycle` (`annual` \| `biennial` \| `perennial`), `evergreen`, `edible`, `toxicToPets` (true, false, or null when unknown), and `sowingMonths`, `floweringMonths`, `harvestMonths` (1 to 12, northern hemisphere).

### Access rules (checked against a real PocketBase on 2026-12-25)

- `users.updateRule`: `id = @request.auth.id && @request.body.aiDailyLimit:isset = false`. Without the second part, a user can raise their own AI limit.
- `gardens`: all rules `owner = @request.auth.id`. Create also needs `@request.auth.id != ""`. Update also needs `(@request.body.owner:isset = false || @request.body.owner = @request.auth.id)`.
- `plants`: all rules `garden.owner = @request.auth.id`. Update also needs `(@request.body.garden:isset = false || @request.body.garden.owner = @request.auth.id) && (@request.body.avatar:isset = false || @request.body.avatar = "" || @request.body.avatar.plant = id)`. Without this, a user can move a plant into another person's garden.
- `plant_photos`: list, view, create, and delete `plant.garden.owner = @request.auth.id`. No updates.
- `species`: list and view for signed-in users. Only the server writes.
- `ai_usage`: superusers only.

## Accounts

- Sign-up needs an invite code (`BADIU_INVITE_CODE` on the server) _(my call)_. This stops unknown people from spending the AI budget. One hook covers email, Google, and Apple, because PocketBase sends all three through the same record-create event.
- Google and Apple use the browser flow on both platforms: the app opens the provider page, the provider returns to `https://<server>/api/badiu/oauth-callback`, and that route redirects to `badiu://oauth`. The route accepts GET (Google) and POST (Apple). The Google client comes from `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the server; the Apple client comes from the admin page.
- The Apple client secret expires after 6 months at most and must be created again.

## AI

- Model `claude-opus-5-6`, effort `medium`, structured JSON output, set on the server by `BADIU_CLAUDE_MODEL`. This model needs 30-day data retention at Anthropic.
- Photos are reduced to 1024 px on the long edge before they are sent (about 1,000 tokens).
- Estimated cost, not measured: about $0.03 to $0.05 for one identification, and about $0.05 once for each new species. Prices are $4 / $20 per million input / output tokens.
- Each user has 20 AI calls a day _(my call)_. Failed calls do not count. A species that is already in the database costs nothing.
- If Claude declines or fails, the user keeps the photo and can add the plant manually.

## Watering (phase 2)

A daily water balance for each plant. The deficit `D` is 0 mm after a watering. Each day:

```
D = max(0, D + ET0 × need × sun − rain × exposure)
due on the first day when D ≥ reserve × correction
```

| Factor | Starting values |
|---|---|
| `ET0` (evapotranspiration: heat, sun, wind, humidity) | from Open-Meteo, daily |
| `need` (species) | low 0.35, moderate 0.65, high 0.9 |
| `sun` (position) | full 1.0, partial 0.7, shade 0.4 |
| `exposure` (rain reaches the plant) | exposed 1.0, under cover 0 |
| `reserve` in mm (what the soil can lose) | pot under 3 L: 3; 3 to 10 L: 5; 10 to 30 L: 9; over 30 L: 13; ground: 30. Drought-tolerant species × 1.5 |
| `correction` (learned per plant, 0.6 to 1.6) | starts at 1. "The soil is still wet" × 1.1. "It was too dry" × 0.9 |

Example: a lemon tree in a 40 L pot in full sun. In July (ET0 about 6 mm): 13 / (6 × 0.65) = every 3 to 4 days. In December (ET0 about 1.5 mm): about every 13 days.

**Rain rule.** If watering is due today or tomorrow, rain reaches the plant, and the expected rain in the next 48 hours (amount × probability) covers at least half of `D`, the app says to wait, unless `D` is already above 1.3 × the limit. The next day it calculates again.

The numbers are starting values _(my call)_ and need calibration with real plants. Each recommendation shows its reason, for example "Wait: 12 mm of rain likely tomorrow (80%)".

## Screens

The owner approved the screens on 2026-12-26: https://claude.ai/artifact/DvxjN9ZZg3TwDiPV3oEyxF. That page shows each screen on iOS and Android, in light and dark. If this document and the page are different, the page is correct.

```
Sign-in ── email (sheet) ── sign-up
My gardens ── account (sheet: language, sign-out) ── garden form
  One garden ── add a plant (sheet) ── photo, names ── plant with two questions
    One plant ── plant form
```

- With only one garden, the app opens it directly. There is no tab bar in phase 1.
- The main action of a garden is always visible: a button at the bottom on iOS, and the floating button on Android.
- One tap on a name saves the plant with the default values (pot, full sun, gets rain). The plant screen then asks for the place and the sun, and each answer saves itself.
- The photo comes first on the plant screen. The actions for the photo are in a menu.
- The weather and watering parts appear in phase 2, "Alguna cosa no va bé?" in phase 3.

The app is in Catalan, Spanish, and English. It follows the phone language, with English for all other languages, and the user can choose another one in the app (owner's decision, 2026-12-26). The choice is on the sign-in screen and in the account sheet.

### Visual style

- **Logo:** a plant with three pink flowers in a clay pot. One vector drawing grows from a seed to flowers, and the app stops it where the moment needs it: sprout (nothing here yet), leaves (no photo), bud (the app looks for the name), flowers (saved).
- **Color:** one green accent and a neutral background for each system. Android uses this green, not the colors of the phone.
- **Light:** two soft circles at the top of a screen, sun from the right and leaves from the left. It is strong when something starts or grows, and quiet on lists. It is never behind forms, long texts, or a large photo.
- **Controls:** the bars, sheets, menus, choices, and symbols of each system.
- **Motion:** the plant and the light move only when something grows or waits. With "Reduce motion", screens fade and all else is still.

## Phases

Each phase gives a usable app and has its own plan.

1. **Accounts, gardens, plants.** Sign-in, gardens with location, plants added manually or from a photo, species sheets, photos and avatar, installation on the phones of friends.
2. **Weather and watering.** Current weather and forecast, the water balance, the rain rule, watering history, one push notification in the morning.
3. **Diagnosis.** Photos of an unhealthy plant, probable causes with confidence, steps to solve the problem, history per plant.
4. **Season.** Monthly planting suggestions for the location, harvest dates and reminders from `harvestMonths`.

## Left to the builder

Component structure inside each feature, exact Catalan, Spanish, and English text, spacing and icons, and the wording of the Claude prompts within the schemas above.
