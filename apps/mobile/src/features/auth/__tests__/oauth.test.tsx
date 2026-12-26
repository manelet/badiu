import { screen, waitFor } from "expo-router/testing-library";
import * as WebBrowser from "expo-web-browser";

import { signInWithProvider } from "@/features/auth/oauth";
import { errorCode } from "@/lib/errors";
import { pb } from "@/lib/pocketbase";
import { press, start, type } from "@/test/app";
import { fakeServer, list, sent, token, user } from "@/test/server";

const EXCHANGE = "/api/collections/users/auth-with-oauth2";
const browser = jest.mocked(WebBrowser.openAuthSessionAsync);

const provider = (name: string) => ({
  name,
  displayName: name,
  state: `${name}-state`,
  authURL: `https://${name}.test/auth?state=${name}-state&redirect_uri=`,
  codeVerifier: `${name}-verifier`,
  codeChallenge: "challenge",
  codeChallengeMethod: "S256",
});

function authServer(names: string[] = ["google", "apple"], exchange?: () => unknown) {
  return fakeServer({
    "GET /api/collections/users/auth-methods": () => ({
      body: { password: { enabled: true }, oauth2: { enabled: true, providers: names.map(provider) } },
    }),
    [`POST ${EXCHANGE}`]: (exchange ?? (() => ({ body: { token: token(), record: user } }))) as never,
    "GET /api/collections/gardens/records": () => ({ body: list([]) }),
  });
}

/** The provider sends the user back to the app with these values. */
function answers(values: Record<string, string>) {
  browser.mockResolvedValueOnce({ type: "success", url: `badiu://oauth?${new URLSearchParams(values)}` });
}

beforeEach(() => jest.clearAllMocks());
afterEach(() => pb.authStore.clear());

it("exchanges the code with the provider's verifier and the same redirect URL", async () => {
  const { requests } = authServer();
  answers({ code: "4/0A&b", state: "google-state" });
  expect(await signInWithProvider("google")).toBe("signedIn");
  const redirectURL = pb.buildURL("/api/badiu/oauth-callback");
  expect(browser).toHaveBeenCalledWith(
    `https://google.test/auth?state=google-state&redirect_uri=${encodeURIComponent(redirectURL)}`,
    "badiu://oauth",
  );
  expect(sent(requests, "POST", EXCHANGE)[0].body).toMatchObject({
    provider: "google",
    code: "4/0A&b",
    codeVerifier: "google-verifier",
    redirectURL,
  });
  expect(pb.authStore.isValid).toBe(true);
});

it.each([
  ["a different state", { code: "c", state: "other" }],
  ["no state", { code: "c" }],
  ["no code", { state: "google-state" }],
  ["an error", { error: "server_error", state: "google-state" }],
])("rejects an answer with %s", async (_name, values) => {
  const { requests } = authServer();
  answers(values as Record<string, string>);
  const error = await signInWithProvider("google").catch((reason) => reason);
  expect(errorCode(error)).toBe("oauth_failed");
  expect(sent(requests, "POST", EXCHANGE)).toHaveLength(0);
});

it("returns 'cancelled' when the user closes the browser", async () => {
  const { requests } = authServer();
  browser.mockResolvedValueOnce({ type: "cancel" } as never);
  expect(await signInWithProvider("google")).toBe("cancelled");
  answers({ error: "user_cancelled_authorize", state: "apple-state" });
  expect(await signInWithProvider("apple")).toBe("cancelled");
  answers({ error: "access_denied", state: "google-state" });
  expect(await signInWithProvider("google")).toBe("cancelled");
  expect(sent(requests, "POST", EXCHANGE)).toHaveLength(0);
});

it("sends the invite code as createData", async () => {
  const { requests } = authServer();
  answers({ code: "c", state: "google-state" });
  await signInWithProvider("google", " pati ");
  expect(sent(requests, "POST", EXCHANGE)[0].body.createData).toEqual({ inviteCode: "pati" });
});

it("shows only the providers that the server has", async () => {
  authServer(["google", "github"]);
  await start();
  expect(await screen.findByRole("button", { name: "Entra amb Google" })).toBeOnTheScreen();
  expect(screen.queryByRole("button", { name: /Apple|github/i })).toBeNull();
});

it("opens the gardens after a sign-in with Google", async () => {
  authServer();
  await start();
  answers({ code: "c", state: "google-state" });
  await press("Entra amb Google");
  expect(await screen.findByText(/Encara no tens cap jardí/)).toBeOnTheScreen();
});

it("opens sign-up with a message when a new user has no invite code", async () => {
  const noInvite = { status: 400, body: { status: 400, data: { inviteCode: { code: "invalid_invite_code" } } } };
  let answer: object = noInvite;
  const { requests } = authServer(["google"], () => answer);
  await start();
  answers({ code: "c", state: "google-state" });
  await press("Entra amb Google");
  expect(await screen.findByText(/Encara no tens compte a badiu/)).toBeOnTheScreen();
  expect(screen).toHavePathname("/sign-up");

  answer = { body: { token: token(), record: user } };
  answers({ code: "c2", state: "google-state" });
  await type("Codi d'invitació", "pati");
  await press("Entra amb Google");
  expect(await screen.findByText(/Encara no tens cap jardí/)).toBeOnTheScreen();
  expect(sent(requests, "POST", EXCHANGE)[1].body.createData).toEqual({ inviteCode: "pati" });
});

it("leaves the link of the provider at once, because Android also gives it to the router", async () => {
  authServer();
  await start("/oauth?code=c&state=s");
  await waitFor(() => expect(screen).toHavePathname("/sign-in"));
});
