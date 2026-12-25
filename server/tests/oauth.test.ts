import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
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

describe("a new account from a provider", () => {
  const google = createServer((request, response) => {
    let text = "";
    request.on("data", (chunk) => (text += chunk));
    request.on("end", () => {
      const form = new URLSearchParams(text);
      if (request.url === "/token") tokenRequests.push(Object.fromEntries(form));
      const id = form.get("code") ?? request.headers.authorization?.split(" ")[1];
      const body =
        request.url === "/token"
          ? { access_token: id, token_type: "Bearer", expires_in: 3600 }
          : { sub: id, id, name: "Anna", email: `${id}@x.test`, email_verified: true };
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify(body));
    });
  });
  const tokenRequests: Record<string, string>[] = [];

  beforeAll(async () => {
    await new Promise<void>((done) => google.listen(0, "127.0.0.1", done));
    const url = `http://127.0.0.1:${(google.address() as AddressInfo).port}`;
    const provider = { name: "google", clientId: "id", clientSecret: "secret" };
    await server.admin.collections.update("users", {
      oauth2: {
        enabled: true,
        providers: [{ ...provider, authURL: `${url}/auth`, tokenURL: `${url}/token`, userInfoURL: `${url}/user` }],
      },
    });
  });
  afterAll(() => void google.close());

  function enter(code: string, createData?: object) {
    return client(server.url)
      .collection("users")
      .authWithOAuth2Code("google", code, "verifier", `${server.url}${CALLBACK}`, createData);
  }

  it("needs the invite code", async () => {
    await expect(enter("berta", {})).rejects.toMatchObject({
      status: 400,
      response: { data: { inviteCode: { code: "invalid_invite_code" } } },
    });
    const { record } = await enter("anna", { inviteCode: INVITE_CODE, aiDailyLimit: 9999 });
    expect(record).toMatchObject({ email: "anna@x.test", aiDailyLimit: 20 });
    expect(tokenRequests.at(-1)).toMatchObject({ code: "anna", code_verifier: "verifier" });
  });

  it("needs no code the next time", async () => {
    await enter("carla", { inviteCode: INVITE_CODE });
    expect((await enter("carla")).record.email).toBe("carla@x.test");
  });
});
