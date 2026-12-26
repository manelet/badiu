# Phase 1: Accounts, Gardens, Plants Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An iOS and Android app where invited people sign in, create gardens, and add plants manually or from a photo, with a species sheet, photos, and an avatar.

**Architecture:** The Expo app talks to one PocketBase server. Gardens, plants, and photos go through the PocketBase SDK and are protected by access rules. Calls to Claude go through `/api/badiu/*` routes in `pb_hooks`, so the key stays on the server.

**Tech Stack:** Expo SDK 58, expo-router, TanStack Query 5, PocketBase 0.43.3 (JS SDK 0.29), Claude API over HTTP, pnpm workspace, vitest (server), jest-expo and React Native Testing Library 14 (app).

**Spec:** `docs/superpowers/specs/2026-12-25-badiu-design.md`. Field lists and access rules are in its "Data model" section; copy them exactly.

> **Folders moved on 2026-12-26:** `app/` is now `apps/mobile/`, and `server/` is now `apps/server/`. Tasks 1 to 8 keep the old names.

## Global Constraints

- Create the app with `--template default@sdk-58`. Add Expo packages only with `npx expo install`.
- PocketBase is 0.43.3 everywhere. `server/scripts/get-pocketbase.sh` downloads it to `server/.bin/` from `https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/` (the project left GitHub after 0.40.6) and checks its SHA-256. Versions before 0.43.2 have a file-handling security defect, so do not use the Homebrew copy.
- Node 22.13 or later on the 22 line, or 24.3 or later on the 24 line.
- No secret in `app/`. Only `EXPO_PUBLIC_PB_URL` is public.
- Every visible string comes from `app/src/i18n`. `ca` is the default; `es` has the same keys.
- Server errors carry a stable code at `response.data.<field>.code`. The app shows text by code, never the server message.
- Hook handlers run in isolation: `require` library files inside each handler, and use only CommonJS without Node APIs.
- Tests never call the real Claude API.
- Upload files as `new File(uri)` from `expo-file-system`. Expo 58 `fetch` rejects `{ uri, name, type }`.
- Bundle ID and Android package: `cat.badiu.app`. URL scheme: `badiu`.
- The custom scheme does not work in Expo Go. Use a development build (`npx expo run:ios`, `npx expo run:android`).

## Review Focus

1. The photo is not a plant, or is too unclear: the app says so and offers manual entry. It never invents a species. (Task 7)
2. The connection fails or is slow during identification: the photo stays on the screen and "try again" works. (Task 7)
3. Location permission is denied: the user can still create a garden by searching for a town. (Task 4)
4. The avatar photo is deleted: the plant shows its newest other photo, or a placeholder. (Task 6)
5. The session is no longer valid (deleted user, expired token): the app returns to sign-in, not to an empty screen. (Task 3)

## File Structure

```
package.json, pnpm-workspace.yaml, .gitignore, README.md
server/
  pb_migrations/1766620800_init.js     collections and rules
  pb_hooks/main.pb.js                  registers hooks and routes, no logic
  pb_hooks/lib/invite.js               invite code check
  pb_hooks/lib/claude.js               the only file that calls Claude
  pb_hooks/lib/quota.js                daily AI limit
  pb_hooks/lib/identify.js             photo -> candidates
  pb_hooks/lib/species.js              species key, schema, find or create
  tests/helpers/server.ts, fakeClaude.ts
  tests/*.test.ts
  Dockerfile, .dockerignore
app/src/
  lib/pocketbase.ts, queryClient.ts, errors.ts
  i18n/index.ts, ca.ts, es.ts
  features/auth/       session.tsx, api.ts, oauth.ts
  features/gardens/    queries.ts, places.ts, GardenForm.tsx
  features/plants/     queries.ts, PlantForm.tsx, SpeciesSheet.tsx
  features/photos/     queries.ts, pick.ts, avatar.ts, PhotoStrip.tsx
  features/identify/   queries.ts, CandidateList.tsx
  app/_layout.tsx, sign-in.tsx, sign-up.tsx, oauth.tsx
  app/(app)/_layout.tsx, index.tsx
  app/(app)/gardens/new.tsx, [gardenId]/index.tsx, [gardenId]/edit.tsx
  app/(app)/plants/new.tsx, from-photo.tsx, [plantId]/index.tsx, [plantId]/edit.tsx
```

Tests for the app go in `app/src/**/__tests__/`, never in `src/app/`, because expo-router treats every file there as a route.

---

### Task 1: Server with collections, access rules, and invite codes

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `.gitignore`, `server/package.json`, `server/pb_migrations/1766620800_init.js`, `server/pb_hooks/main.pb.js`, `server/pb_hooks/lib/invite.js`, `server/tests/helpers/server.ts`
- Test: `server/tests/rules.test.ts`, `server/tests/invite.test.ts`

**Interfaces:**
- Produces: `startServer(env?: Record<string, string>): Promise<TestServer>`, where `TestServer = { url: string; admin: PocketBase; signUp(email: string): Promise<PocketBase>; stop(): Promise<void> }`. The default env has `BADIU_INVITE_CODE=pati`.
- Produces: error code `invalid_invite_code` at `response.data.inviteCode.code`.

- [ ] **Step 1: Prepare the repository.** Run `git init`. Write `server/scripts/get-pocketbase.sh`, run it, and run `server/.bin/pocketbase --version` (expected: `0.43.3`). Workspace packages: `app`, `server`. Ignore `node_modules`, `pb_data`, `.env*`, `app/ios`, `app/android`, `.expo`.
- [ ] **Step 2: Write `startServer`.** It uses a new temporary `--dir`, a free port, `--hooksDir` and `--migrationsDir` from `server/`, and the binary from `POCKETBASE_BIN` or `server/.bin/pocketbase`. Create the superuser with `pocketbase superuser upsert` before `serve`. Wait for `GET /api/health`.
- [ ] **Step 3: Write the failing tests.**

```ts
// invite.test.ts
it("rejects sign-up without the code", async () => {
  await expect(create({ email: "a@x.test" })).rejects.toMatchObject({
    status: 400, response: { data: { inviteCode: { code: "invalid_invite_code" } } } });
});
it("accepts the code in any case and with spaces, and sets the limit on the server", async () => {
  const user = await create({ email: "a@x.test", inviteCode: " Pati ", aiDailyLimit: 9999 });
  expect(user.aiDailyLimit).toBe(20);
});
it("rejects every sign-up when the server has no code configured", ...) // env BADIU_INVITE_CODE="" and inviteCode "" -> 400

// rules.test.ts: users A and B, each with one garden
it("hides A's gardens, plants, and photos from B")          // totalItems 0 for each collection
it("does not let A create a garden owned by B")             // 400
it("does not let B add a plant to A's garden")              // 400
it("does not let A move a plant into B's garden")           // 404
it("does not let A use a photo of another plant as avatar") // 404
it("does not let A change aiDailyLimit, but lets A change name") // 404, then 200
it("clears avatar when its photo is deleted")               // avatar === ""
it("deletes plants and photos with their garden")           // 404 for both
it("does not let a user read ai_usage or write species")    // 403
```

- [ ] **Step 4: Run `pnpm --filter server test`.** Expected: FAIL, the collections do not exist.
- [ ] **Step 5: Write the migration** with all phase 1 collections and rules from the spec. Create `gardens` and `species` first, then `plants` without `avatar`, then `plant_photos`, then add `avatar` and set `plants.updateRule`, because the two collections refer to each other. Set `gardens.name` max 80 and the other limits from the spec. The down function deletes the collections in reverse order.
- [ ] **Step 6: Write `isValidInvite(given: unknown, expected: string): boolean`** in `invite.js` and the `onRecordCreateRequest` hook for `users`. Superusers skip the check. Throw `new BadRequestError("Invalid invite code.", { inviteCode: new ValidationError("invalid_invite_code", "Invalid invite code.") })`.
- [ ] **Step 7: Run the tests.** Expected: PASS.
- [ ] **Step 8: Commit** `feat(server): add collections, access rules, and invite codes`.

---

### Task 2: Claude proxy: identify a photo and create species sheets

**Files:**
- Create: `server/pb_hooks/lib/claude.js`, `quota.js`, `identify.js`, `species.js`, `server/tests/helpers/fakeClaude.ts`
- Modify: `server/pb_hooks/main.pb.js`
- Test: `server/tests/identify.test.ts`, `server/tests/species.test.ts`, `server/tests/speciesKey.test.ts`

**Interfaces:**
- Consumes: `startServer(env)`, `signUp(email)`.
- Produces `POST /api/badiu/identify`, body `{ image: string /* base64 JPEG */, locale: "ca" | "es" }`, response `{ isPlant: boolean, candidates: Candidate[] }`, where `Candidate = { scientificName: string, commonName: string, confidence: "high" | "medium" | "low", reason: string }`. At most 3 candidates, best first.
- Produces `POST /api/badiu/species`, body `{ scientificName: string }`, response: the `species` record.
- Produces error codes in `response.data.ai.code`: `ai_limit_reached` (429), `ai_unavailable` (502), `ai_declined` (502), `species_not_found` (404), `invalid_image` (400).
- Produces `askClaude({ system, content, schema }): { data, usage }` for later phases.

- [ ] **Step 1: Write `startFakeClaude(): Promise<{ url: string; requests: any[]; reply(body: object, status?: number): void; stop(): Promise<void> }>`.** Replies are queued. Pass its URL to the server as `ANTHROPIC_BASE_URL`.
- [ ] **Step 2: Write the failing tests.**

```ts
// identify.test.ts
it("sends the photo to Claude and returns candidates", async () => {
  claude.reply(message({ isPlant: true, candidates: [lemon] }));
  expect(await identify(a, photo)).toEqual({ isPlant: true, candidates: [lemon] });
  expect(claude.requests[0]).toMatchObject({ model: "claude-opus-5-6", max_tokens: 16000,
    fallbacks: "default", output_config: { effort: "medium", format: { type: "json_schema" } } });
});
it("returns no candidates when isPlant is false")       // even if Claude sends some
it("keeps only the first 3 candidates")
it("needs a signed-in user")                            // 401
it("rejects an empty image")                            // 400 invalid_image, no Claude request
it("retries once after schema_enforcement_failed")      // 2 requests, 200
it("returns ai_declined after stop_reason refusal")     // 502
it("returns ai_unavailable after max_tokens, HTTP 529, or no connection") // 502 each
it("stops at the daily limit", ...)                     // admin sets aiDailyLimit 1: second call 429, 1 Claude request
it("records tokens and status in ai_usage")             // ok + tokens; failed after an error

// species.test.ts
it("creates a species once and then uses the saved one") // 2 calls, 1 Claude request, same id
it("finds the same species for 'Citrus limon', 'citrus × limon', and 'Citrus limon (L.) Osbeck'")
it("saves under the accepted name when Claude corrects a synonym") // asking again with the synonym's accepted name: no new record
it("returns species_not_found for a name that is not a plant")     // 404, nothing saved
it("does not count a saved species against the daily limit")

// speciesKey.test.ts (imports species.js directly)
expect(speciesKey("  Citrus × limon (L.) Osbeck ")).toBe("citrus limon");
expect(speciesKey("Lavandula angustifolia 'Hidcote'")).toBe("lavandula angustifolia");
expect(speciesKey("Monstera")).toBe("monstera");
```

- [ ] **Step 3: Run the tests.** Expected: FAIL with 404 on both routes.
- [ ] **Step 4: Write `askClaude`.** `$http.send` to `${ANTHROPIC_BASE_URL || "https://api.anthropic.com"}/v1/messages`, timeout 45 seconds for each attempt. Headers: `x-api-key`, `anthropic-version: 2026-10-21`, `anthropic-beta: server-side-fallback-2026-07-01`. The model comes from `BADIU_CLAUDE_MODEL`, default `claude-opus-5-6`. Do not send `thinking` or `temperature`. Check `stop_reason` before parsing: parse the last `text` block only for `end_turn`; retry once for `schema_enforcement_failed`; `refusal` gives `ai_declined`; everything else gives `ai_unavailable`.
- [ ] **Step 5: Write the quota functions** `startUse(app, user, kind): Record` and `finishUse(app, use, status, usage)`. Count the user's `ai_usage` records since 00:00 UTC. Save the record before the call, so parallel calls also count.
- [ ] **Step 6: Write the schemas.** Every object has `additionalProperties: false` and all keys in `required`. The API does not accept `minimum`, `maxLength`, or `nullable`; write `["boolean", "null"]` for `toxicToPets` and an integer `enum` of 1 to 12 for months. The species answer is `{ found: boolean, acceptedName: string, profile }`, with `profile` as `anyOf` the profile object and `null`.
- [ ] **Step 7: Write the prompts.** Identify: return `isPlant: false` when there is no plant or it is too unclear, never guess to fill the list, `commonName` and `reason` in the request locale. Species: use the accepted botanical name, months for the northern hemisphere and a Mediterranean climate, `null` for unknown toxicity, texts in Catalan and Spanish, `careNotes` of at most 80 words.
- [ ] **Step 8: Write `findOrCreateSpecies(app, user, scientificName): Record` and register both routes** with `$apis.requireAuth("users")`, and `$apis.bodyLimit(8 * 1024 * 1024)` on identify. If the unique `key` fails on save because another user was first, return the saved record.
- [ ] **Step 9: Run the tests.** Expected: PASS.
- [ ] **Step 10: Commit** `feat(server): add plant identification and species sheets`.

---

### Task 3: App with email sign-up, sign-in, and a protected area

**Files:**
- Create: `app/` from the template; `app/src/lib/*`, `app/src/i18n/*`, `app/src/features/auth/session.tsx`, `app/src/features/auth/api.ts`, `app/src/app/_layout.tsx`, `sign-in.tsx`, `sign-up.tsx`, `(app)/_layout.tsx`, `(app)/index.tsx`
- Test: `app/src/lib/__tests__/errors.test.ts`, `app/src/features/auth/__tests__/session.test.tsx`

**Interfaces:**
- Consumes: error codes from Tasks 1 and 2.
- Produces: `pb: PocketBase` from `lib/pocketbase.ts`; `queryClient` from `lib/queryClient.ts`.
- Produces: `errorCode(error: unknown): string` (the first `response.data.*.code`, or `"offline"` for status 0, or `"unknown"`) and `errorText(error: unknown): string`.
- Produces: `useSession(): { status: "loading" | "signedOut" | "signedIn"; user: User | null }`, `signIn(email, password)`, `signUp({ name, email, password, inviteCode })`, `signOut()`, `requestPasswordReset(email)`.
- Produces: `t(key: keyof typeof ca, params?): string`.

- [ ] **Step 1: Create the app.** Run `npx create-expo-app@latest app --template default@sdk-58`, then `npm run reset-project` in `app/` and answer `n`, so the example files are deleted. Set the name `badiu`, the scheme, and both IDs from Global Constraints. Install `expo-secure-store expo-localization expo-network` with `npx expo install`, and `pocketbase @tanstack/react-query i18n-js` with pnpm. Set up `jest-expo` and `@testing-library/react-native` 14.
- [ ] **Step 2: Write the failing tests.**

```ts
// errors.test.ts
expect(errorCode(new ClientResponseError({ status: 400, response: { data: { inviteCode: { code: "invalid_invite_code" } } } }))).toBe("invalid_invite_code");
expect(errorCode(new ClientResponseError({ status: 0 }))).toBe("offline");
expect(errorCode(new Error("x"))).toBe("unknown");

// session.test.tsx, with renderRouter
it("shows sign-in when there is no saved session")
it("shows the gardens screen when there is a saved session")
it("returns to sign-in and clears cached data when the server answers 401 to authRefresh")
it("stays signed in when authRefresh fails because the phone is offline")
it("shows the invite code message when sign-up is rejected")
```

- [ ] **Step 3: Run `pnpm --filter app test`.** Expected: FAIL, the modules do not exist.
- [ ] **Step 4: Write `pocketbase.ts`.** Use `AsyncAuthStore` with `expo-secure-store` under the key `pb_auth`. Call `pb.autoCancellation(false)`; otherwise the SDK cancels parallel TanStack Query requests to the same collection.
- [ ] **Step 5: Write `queryClient.ts`.** Connect `onlineManager` to `expo-network` and `focusManager` to `AppState`. Do not retry 4xx errors.
- [ ] **Step 6: Write the session provider and screens.** Protect `(app)` with `<Stack.Protected guard={status === "signedIn"}>` and keep the splash screen while `loading`. Run `authRefresh` at start. Sign-out calls `queryClient.clear()`, so the next user never sees old data. The sign-up form has name, email, password (at least 8 characters), and invite code.
- [ ] **Step 7: Run the tests.** Expected: PASS.
- [ ] **Step 8: Check on a simulator.** Start the server with `BADIU_INVITE_CODE=pati`, run `npx expo run:ios`, sign up, close and open the app. Expected: still signed in.
- [ ] **Step 9: Commit** `feat(app): add email accounts and protected navigation`.

---

### Task 4: Gardens

**Files:**
- Create: `app/src/features/gardens/{queries.ts,places.ts,GardenForm.tsx}`, `app/src/app/(app)/gardens/new.tsx`, `[gardenId]/index.tsx`, `[gardenId]/edit.tsx`
- Modify: `app/src/app/(app)/index.tsx`
- Test: `app/src/features/gardens/__tests__/{places.test.ts,GardenForm.test.tsx}`

**Interfaces:**
- Consumes: `pb`, `useSession`, `t`, `errorText`.
- Produces: `type Garden = { id; name; latitude; longitude; placeName; timezone }`; `useGardens()`, `useGarden(id)`, `useSaveGarden()`, `useDeleteGarden()`; query keys `["gardens"]` and `["gardens", id]`.
- Produces: `type Place = { name: string; region: string; latitude: number; longitude: number; timezone: string }`; `searchPlaces(text: string, locale: string): Promise<Place[]>`; `currentPlace(): Promise<Place | "denied">`.

- [ ] **Step 1: Write the failing tests.**

```ts
// places.test.ts, with a mocked fetch and expo-location
it("maps a search result", async () => { // Badalona: 41.45004, 2.24741, Europe/Madrid, admin1 Catalunya
  expect(await searchPlaces("Badalona", "ca")).toEqual([{ name: "Badalona", region: "Catalunya", latitude: 41.45, longitude: 2.25, timezone: "Europe/Madrid" }]);
});
it("returns [] when the service has no results")   // the API leaves out `results`
it("does not search with fewer than 2 characters") // no fetch
it("returns 'denied' when permission is refused")

// GardenForm.test.tsx
it("creates a garden from a searched town after location permission is denied")
it("needs a name and a place before saving")
it("warns that deleting a garden also deletes its plants and photos")
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Write `places.ts`.** Search with `https://geocoding-api.open-meteo.com/v1/search?name=&count=5&language=`. For the current position, use `expo-location` foreground permission, the device timezone, and reverse geocoding for the name. Round coordinates to 2 decimals.
- [ ] **Step 4: Write the queries, form, and screens.** The home screen lists gardens with their number of plants. With no gardens, it shows one button to create the first. With one garden, it opens that garden directly. Show the Open-Meteo attribution on the place search.
- [ ] **Step 5: Run the tests.** Expected: PASS.
- [ ] **Step 6: Commit** `feat(app): add gardens with location`.

---

### Task 5: Plants, added manually

**Files:**
- Create: `app/src/features/plants/{queries.ts,PlantForm.tsx,SpeciesSheet.tsx}`, `app/src/app/(app)/plants/new.tsx`, `[plantId]/index.tsx`, `[plantId]/edit.tsx`
- Modify: `app/src/app/(app)/gardens/[gardenId]/index.tsx`
- Test: `app/src/features/plants/__tests__/{PlantForm.test.tsx,SpeciesSheet.test.tsx}`

**Interfaces:**
- Consumes: `useGarden`, `POST /api/badiu/species`.
- Produces: `type Plant` and `type Species` with the spec's fields; `usePlants(gardenId)`, `usePlant(id)` (expands `species` and `avatar`), `useSavePlant()`, `useDeletePlant()`, `useFetchSpecies()`; query keys `["plants", { gardenId }]` and `["plants", id]`.
- Produces: `<PlantForm initial={Partial<Plant>} onSaved={(plant: Plant) => void} />`, which Task 7 uses again.

- [ ] **Step 1: Write the failing tests.**

```ts
// PlantForm.test.tsx
it("saves with only a nickname")                                  // defaults: pot, full sun, rainExposed true
it("asks for litres only when the plant is in a pot")
it("accepts '7,5' as 7.5 litres")
it("saves the plant even when the species sheet fails")           // plant saved, message shown
it("fetches the species sheet when a scientific name is given")
// SpeciesSheet.test.tsx
it("shows care texts in the app language")
it("shows 'unknown' for toxicToPets null, not 'safe'")
it("shifts harvest months by 6 in the southern hemisphere")       // latitude -34, [11,12,1] -> [5,6,7]
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Write the queries, form, sheet, and screens.** Save the plant first, then fetch the species and link it, so an AI failure never loses the plant. The detail screen has a "complete the sheet" button when `species` is empty. After a save or delete, invalidate `["plants"]` and `["gardens"]`.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(app): add plants and species sheets`.

---

### Task 6: Plant photos and avatar

**Files:**
- Create: `app/src/features/photos/{queries.ts,pick.ts,avatar.ts,PhotoStrip.tsx}`
- Modify: `app/src/app/(app)/plants/[plantId]/index.tsx`, `app/src/app/(app)/gardens/[gardenId]/index.tsx`
- Test: `app/src/features/photos/__tests__/{avatar.test.ts,PhotoStrip.test.tsx}`

**Interfaces:**
- Consumes: `Plant`, `usePlant`.
- Produces: `pickPhoto(source: "camera" | "library"): Promise<PickedPhoto | null>`, where `PickedPhoto = { uri: string; takenAt: string }` and `uri` is a JPEG of at most 1600 px on the long edge.
- Produces: `usePhotos(plantId)`, `useAddPhoto()` (`{ plantId, photo: PickedPhoto, asAvatar?: boolean }`), `useDeletePhoto()`, `useSetAvatar()`, `usePhotoUrl(photo, thumb?: "200x200" | "800x0"): string | undefined`, `avatarPhoto(plant, photos): PlantPhoto | null`.

- [ ] **Step 1: Write the failing tests.**

```ts
// avatar.test.ts
it("uses the chosen avatar")
it("uses the newest photo when no avatar is chosen")
it("returns null when there are no photos")
// PhotoStrip.test.tsx
it("shows the newest remaining photo after the avatar is deleted")
it("does nothing when the user cancels the camera")
it("explains how to turn on camera access after it is denied")
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Write `pick.ts`** with `expo-image-picker` and `expo-image-manipulator` (JPEG, quality 0.8). Set the camera and photo permission texts in `app.json` in Catalan, with Spanish through `locales`.
- [ ] **Step 4: Write the queries.** Upload a `FormData` with `plant`, `takenAt`, and `image` as `new File(uri)`. Photos are protected: `usePhotoUrl` adds a token from `pb.files.getToken()`. Cache the token for 90 seconds, because PocketBase file tokens are short-lived. Give `expo-image` the record id and thumb as `cacheKey`, so a new token does not download the image again.
- [ ] **Step 5: Run the tests.** Expected: PASS.
- [ ] **Step 6: Check on a simulator and on one real phone.** Add a photo from the library and one from the camera, then set the second as avatar. Expected: the garden list shows it. This step proves the `File` upload, which the tests mock.
- [ ] **Step 7: Commit** `feat(app): add plant photos and avatar`.

---

### Task 7: Add a plant from a photo

**Files:**
- Create: `app/src/features/identify/{queries.ts,CandidateList.tsx}`, `app/src/app/(app)/plants/from-photo.tsx`
- Modify: `app/src/app/(app)/gardens/[gardenId]/index.tsx` (the add button offers "photo" first, then "manual")
- Test: `app/src/features/identify/__tests__/from-photo.test.tsx`

**Interfaces:**
- Consumes: `pickPhoto`, `useAddPhoto`, `PlantForm`, `POST /api/badiu/identify`, `errorCode`.
- Produces: `useIdentify(): UseMutationResult<IdentifyResult, Error, PickedPhoto>`.

- [ ] **Step 1: Write the failing tests.**

```ts
it("goes from photo to saved plant with one confirmation") // choose candidate -> form filled -> save -> photo is the avatar
it("says that no plant was found and offers another photo or manual entry") // isPlant false
it("keeps the photo and offers 'try again' when offline")  // 2nd attempt uses the same uri, camera not opened again
it("offers manual entry with the photo when the daily limit is reached") // ai_limit_reached
it("offers 'none of these', which opens an empty form with the photo")
it("keeps the plant when the photo upload fails, and offers to upload again")
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Write `useIdentify`.** Reduce the photo to 1024 px on the long edge, JPEG quality 0.7, `base64: true`, and send it with the locale. The request times out after 100 seconds, which is longer than two server attempts of 45 seconds.
- [ ] **Step 4: Write the screen.** States: photo with progress, candidates with confidence and reason, form, saved. The nickname starts as the common name.
- [ ] **Step 5: Run the tests.** Expected: PASS.
- [ ] **Step 6: Check with the real Claude API** and 5 photos of known plants, plus 1 photo that is not a plant. This costs about $0.50; ask the owner before running it. Write the results, the token counts from `ai_usage`, and the real cost in the README.
- [ ] **Step 7: Commit** `feat(app): add plants from a photo`.

---

### Task 8: Google and Apple sign-in

**Files:**
- Create: `app/src/features/auth/oauth.ts`, `app/src/app/oauth.tsx`
- Modify: `server/pb_hooks/main.pb.js`, `app/src/app/sign-in.tsx`, `app/src/app/sign-up.tsx`
- Test: `server/tests/oauthCallback.test.ts`, `app/src/features/auth/__tests__/oauth.test.ts`

**Interfaces:**
- Consumes: `pb`, the invite hook from Task 1.
- Produces: `GET` and `POST /api/badiu/oauth-callback`, which answer 302 to `badiu://oauth?code=…&state=…` or `badiu://oauth?error=…`.
- Produces: `signInWithProvider(name: "google" | "apple", inviteCode?: string): Promise<"signedIn" | "cancelled">`.

- [ ] **Step 1: Write the failing tests.**

```ts
// oauthCallback.test.ts
it("redirects a GET with code and state to the app")
it("redirects a form POST with code and state to the app") // Apple
it("encodes special characters, and passes on a provider error")
// oauth.test.ts, with mocked expo-web-browser and pb
it("exchanges the code with the provider's verifier and the same redirect URL")
it("rejects an answer with a different state")             // no exchange
it("returns 'cancelled' when the user closes the browser") // also for Apple's error=user_cancelled_authorize
it("sends the invite code as createData")
it("opens sign-up with a message when a new user has no invite code") // invalid_invite_code
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Write the callback route.** Read `code`, `state`, and `error` from `e.request.url.query()` for GET and `e.request.formValue()` for POST.
- [ ] **Step 4: Write `signInWithProvider`.** Get the provider from `listAuthMethods()`, open `authURL + encodeURIComponent(redirectUrl)` with `WebBrowser.openAuthSessionAsync(url, "badiu://oauth")`, check `state`, then call `authWithOAuth2Code`. Show only providers that the server returns. `oauth.tsx` redirects to `/`, because Android can also deliver the link to the router.
- [ ] **Step 5: Run the tests.** Expected: PASS.
- [ ] **Step 6: Commit** `feat: add Google and Apple sign-in`.

---

### Task 9: Deployment and installation on phones

Needs the owner: access to their Coolify server, a private Git repository that Coolify can read, a host name that points to the server, an Expo account, an Apple Developer account, a Google Cloud project, and an Anthropic API key. Do not create accounts or paid resources without the owner's confirmation.

**Files:**
- Create: `apps/server/Dockerfile`, `apps/server/.dockerignore`, `apps/mobile/eas.json`, `README.md`

- [ ] **Step 1: Write the Dockerfile.** Alpine, PocketBase 0.43.3 through `get-pocketbase.sh`, `pb_hooks` and `pb_migrations` copied in, data in `/pb/pb_data`, command `serve --http=0.0.0.0:8090`, and a `HEALTHCHECK` that calls `/api/health` with `wget`. Run `docker build` and `docker run`. Expected: the container becomes `healthy`.
- [ ] **Step 2: Create the application in Coolify.** Build pack Dockerfile, Base Directory `/apps/server`, Ports Exposes `8090`, domain `https://<server>`, and a Volume Mount with Destination Path `/pb/pb_data`. Runtime variables: `ANTHROPIC_API_KEY`, `BADIU_INVITE_CODE`. Leave the dashboard health check off, because it replaces the one in the Dockerfile.
- [ ] **Step 3: Turn off rolling updates.** Set Container naming to "Consistent name (no rolling updates)". By default, Coolify runs the old and the new container together during an update, and two PocketBase processes must not use the same SQLite files. The cost is an interruption of a few seconds for each deployment.
- [ ] **Step 4: Check that the data survives.** Deploy, create a user, and deploy again. Expected: the user still exists, and only one container used the volume at any time.
- [ ] **Step 5: Set up PocketBase in its admin page:** superuser, SMTP for password reset, a daily backup that keeps 7 copies, and rate limits for the auth routes. Set the trusted proxy header to `X-Forwarded-For`; otherwise all users share the address of the Coolify proxy and one rate limit. If the owner has S3 storage, send the backups there, so a copy exists outside the server.
- [ ] **Step 6: Set up the providers.** Google: a web client with the redirect URL `https://<server>/api/badiu/oauth-callback`; put its ID and secret in the runtime variables `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Apple: an App ID, a Services ID with the same URL, and a key; create the client secret in the PocketBase admin page and write its expiry date in the README.
- [ ] **Step 7: Build the apps.** `eas build` with an internal profile: an APK for Android and TestFlight for iOS.
- [ ] **Step 8: Check on one iPhone and one Android phone.** Sign up with email, Google, and Apple; create a garden; add a plant from a photo; sign in as a second user and make sure that no data of the first is visible. Restore yesterday's backup into a local PocketBase and open it.
- [ ] **Step 9: Commit** `chore: add deployment and build configuration`.
