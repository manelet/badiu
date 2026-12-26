import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { client, INVITE_CODE, startServer, type TestServer } from "./helpers/server";

let server: TestServer;
beforeAll(async () => void (server = await startServer()));
afterAll(() => server.stop());

const CALLBACK = "/api/badiu/oauth-callback";

async function redirect(path: string, options: RequestInit = {}) {
  const response = await fetch(server.url + path, { redirect: "manual", ...options });
  return { status: response.status, location: response.headers.get("location") };
}

describe("callback", () => {
  it("redirects a GET with code and state to the app", async () => {
    expect(await redirect(`${CALLBACK}?code=c1&state=s1&scope=email`)).toEqual({
      status: 302,
      location: "badiu://oauth?code=c1&state=s1",
    });
  });

  it("redirects a form POST with code and state to the app", async () => {
    const body = new URLSearchParams({ code: "c2", state: "s2", user: '{"name":"Anna"}' });
    expect(await redirect(CALLBACK, { method: "POST", body })).toEqual({
      status: 302,
      location: "badiu://oauth?code=c2&state=s2",
    });
  });

  it("encodes special characters, and passes on a provider error", async () => {
    const code = "4/0A&state=x #é";
    const { location } = await redirect(`${CALLBACK}?${new URLSearchParams({ code, state: "s" })}`);
    expect(Object.fromEntries(new URL(location!).searchParams)).toEqual({ code, state: "s" });
    const failed = await redirect(CALLBACK, {
      method: "POST",
      body: new URLSearchParams({ error: "user_cancelled_authorize", state: "s" }),
    });
    expect(failed.location).toBe("badiu://oauth?error=user_cancelled_authorize&state=s");
  });
});

const tokenRequests: { form: Record<string, string>; login: string }[] = [];
const google = createServer((request, response) => {
  let text = "";
  request.on("data", (chunk) => (text += chunk));
  request.on("end", () => {
    const form = new URLSearchParams(text);
    const [, authorization = ""] = request.headers.authorization?.split(" ") ?? [];
    if (request.url === "/token") {
      tokenRequests.push({ form: Object.fromEntries(form), login: Buffer.from(authorization, "base64").toString() });
    }
    const id = form.get("code") ?? authorization;
    const body =
      request.url === "/token"
        ? { access_token: id, token_type: "Bearer", expires_in: 3600 }
        : { sub: id, id, name: "Anna", email: `${id}@x.test`, email_verified: true };
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify(body));
  });
});

/** The settings of a provider in the admin page, with the addresses of the server above. */
function fakeProvider(name: string) {
  const url = `http://127.0.0.1:${(google.address() as AddressInfo).port}`;
  const addresses = { authURL: `${url}/auth`, tokenURL: `${url}/token`, userInfoURL: `${url}/user` };
  return { name, clientId: `${name}-id`, clientSecret: `${name}-secret`, ...addresses };
}

beforeAll(() => new Promise<void>((done) => google.listen(0, "127.0.0.1", done)));
afterAll(() => void google.close());

function enter(url: string, provider: string, code: string, createData?: object) {
  return client(url)
    .collection("users")
    .authWithOAuth2Code(provider, code, "verifier", `${url}${CALLBACK}`, createData);
}

describe("a new account from a provider", () => {
  beforeAll(async () => {
    await server.admin.collections.update("users", { oauth2: { enabled: true, providers: [fakeProvider("google")] } });
  });

  it("needs the invite code", async () => {
    await expect(enter(server.url, "google", "berta", {})).rejects.toMatchObject({
      status: 400,
      response: { data: { inviteCode: { code: "invalid_invite_code" } } },
    });
    const createData = { inviteCode: INVITE_CODE, aiDailyLimit: 9999 };
    const { record } = await enter(server.url, "google", "anna", createData);
    expect(record).toMatchObject({ email: "anna@x.test", aiDailyLimit: 20 });
    expect(tokenRequests.at(-1)!.form).toMatchObject({ code: "anna", code_verifier: "verifier" });
  });

  it("needs no code the next time", async () => {
    await enter(server.url, "google", "carla", { inviteCode: INVITE_CODE });
    expect((await enter(server.url, "google", "carla")).record.email).toBe("carla@x.test");
  });
});

describe("Google from the environment", () => {
  let other: TestServer;
  afterEach(() => other.stop());

  const login = (id: string) => ({ GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: "secret" });
  async function providers() {
    const { oauth2 } = await client(other.url).collection("users").listAuthMethods();
    return Object.fromEntries(
      oauth2.providers.map(({ name, authURL }) => [name, new URL(authURL).searchParams.get("client_id")]),
    );
  }

  it("is off without both variables", async () => {
    other = await startServer({ GOOGLE_CLIENT_ID: "one", GOOGLE_CLIENT_SECRET: "" });
    expect(await providers()).toEqual({});
  });

  it("is on after the first start, and a later start changes it", async () => {
    other = await startServer(login("one"));
    expect(await providers()).toEqual({ google: "one" });
    other = await other.restart(login("two"));
    expect(await providers()).toEqual({ google: "two" });
  });

  it("keeps the other providers of the admin page", async () => {
    other = await startServer();
    await other.admin.collections.update("users", { oauth2: { enabled: true, providers: [fakeProvider("apple")] } });
    other = await other.restart(login("one"));
    expect(await providers()).toEqual({ apple: "apple-id", google: "one" });
    // The stand-in is not Apple, so the sign-in fails, but only after the server sent its secret.
    const before = tokenRequests.length;
    await enter(other.url, "apple", "anna").catch(() => {});
    expect(tokenRequests[before].login).toBe("apple-id:apple-secret");
  });

  it("does not change the settings of the admin page without the variables", async () => {
    other = await startServer();
    await other.admin.collections.update("users", { oauth2: { enabled: true, providers: [fakeProvider("google")] } });
    other = await other.restart({});
    expect(await providers()).toEqual({ google: "google-id" });
  });
});
