# badiu 🪴

An iOS and Android app to look after the plants of a patio or a garden. In Badalona, *badiu* means patio.

| Folder | Contents |
|---|---|
| `apps/mobile/` | The app: Expo SDK 58, expo-router, TanStack Query |
| `apps/server/` | The server: PocketBase 0.43.3 with JavaScript hooks. It has the data, the photos, and the calls to the Claude API |
| `docs/superpowers/` | The design and the plans |

This is a pnpm monorepo. A new application or service is a new folder in `apps/` with its own `package.json`. Code that two of them share goes in `packages/`.

## Run it on this computer

You need Node.js 24, pnpm, and Xcode or Android Studio.

```sh
pnpm install
cp apps/server/.env.example apps/server/.env   # add the Anthropic key
pnpm server                                    # http://localhost:8190, admin page at /_/
cd apps/mobile && pnpm ios                     # or: pnpm android
```

- The first build of the app takes some minutes. Then `pnpm mobile` in the root is sufficient, except after a change of native packages.
- The first start opens a page to create the administrator. The data is in `apps/server/pb_data`. Restart the server after a change in `pb_hooks`.
- For an Android emulator, first run `adb reverse tcp:8190 tcp:8190`.
- A phone on the same Wi-Fi finds the server on the computer that runs Metro.

Tests do not use the network or the Claude API:

```sh
pnpm test
```

## Put the server on Coolify

1. Create an application from this repository. Build pack: **Dockerfile**. Base Directory: `/apps/server`. Ports Exposes: `8090`. Domain: `https://<server>`.
2. Add a **Volume Mount** with the destination path `/pb/pb_data`. Without it, each deployment deletes all data.
3. Set the container name to **Consistent name (no rolling updates)**. Two PocketBase processes must not use the same database. Each deployment stops the server for some seconds.
4. Leave the health check of the dashboard off. The Dockerfile has one.
5. Add the runtime variables:

   | Variable | Value |
   |---|---|
   | `ANTHROPIC_API_KEY` | A key of the Claude Console. Set a monthly spend limit there. |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional. See *Google and Apple sign-in*. |
   | `BADIU_INVITE_CODE` | The code that a new user must write. Without it, nobody can sign up. Use a long one: it protects your AI budget. |

6. Deploy. Then open the terminal of the container and create the administrator: `/pb/pocketbase superuser upsert <email> <password>`.
7. Open `https://<server>/_/` and go to **Settings**:
   - **Application:** the application URL, and `X-Forwarded-For` as the user IP proxy header. Turn on the rate limits. Without the header, all users share one limit.
   - **Mail settings:** an SMTP server. The app needs it for "I forgot my password".
   - **Backups:** every day (`0 4 * * *`), 7 copies. Use S3 storage if you have it, so that a copy exists outside the server.
8. Deploy again and make sure that the administrator can still sign in. This proves that the volume works.

To restore a backup on this computer, unzip it into `apps/server/pb_data` and run `pnpm server`.

## Google and Apple sign-in

The app shows a button only for a provider that is set up on the server.

**Google**

1. Open the [clients page of Google Cloud](https://console.cloud.google.com/auth/clients). For a new project, first give the name of the app and the audience **External**.
2. Create a client of the type **Web application** with these authorized redirect URIs:
   - `http://127.0.0.1:8190/api/badiu/oauth-callback` for this computer. Do not write `localhost`: Google compares the exact text.
   - `https://<server>/api/badiu/oauth-callback` for Coolify
3. Copy the client secret immediately. Google shows it one time only.
4. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `apps/server/.env`, and as runtime variables in Coolify. Start the server again.

On this computer, start the app with `pnpm mobile --localhost`. Google does not accept the Wi-Fi address of the computer, so a real phone needs the server on Coolify.

**Apple**

1. In the Apple Developer portal, create an App ID with *Sign in with Apple*, a Services ID with the redirect URL `https://<server>/api/badiu/oauth-callback`, and a key.
2. Set up the provider in the admin page: **Collections > users > Options > OAuth2**. Make the client secret with the button there. It is valid for 6 months at most.

Apple client secret expires on: *not created yet*

## Put the app on phones

You need an Expo account, and a paid Apple Developer account for iPhones.

```sh
npm install -g eas-cli
cd apps/mobile && eas init
eas env:set --name EXPO_PUBLIC_PB_URL --value https://<server> --environment production --visibility plaintext
eas build --profile phones --platform android              # gives a link to an APK
eas build --profile phones --platform ios --auto-submit    # sends the app to TestFlight
```

## Languages

The app is in Catalan, Spanish, and English. It starts in the language of the phone, or in English if it does not have that language. The user can choose another one in the app.

To add a language, add its texts in `apps/mobile/src/i18n/` and `apps/mobile/languages/`, its code in `apps/mobile/app.json`, and its name in `LANGUAGES` of `apps/server/pb_hooks/lib/identify.js`. Also add it to the species sheet in `lib/species.js`: a saved sheet has only the languages that existed when Claude wrote it.

## AI use and cost

- The server calls Claude (`claude-opus-5-6`) to identify a photo and to write a species sheet. All users share one sheet for each species, so the server pays for it one time.
- Each user can make 20 calls each day. Change `aiDailyLimit` of a user in the admin page. The `ai_usage` collection shows the tokens of each call.
- This model needs an organization with 30-day data retention: Anthropic keeps the photos and answers for that time. Set `BADIU_CLAUDE_MODEL` to use another model.
- The app removes the location from each photo before it sends it.
