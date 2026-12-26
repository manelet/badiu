import type PocketBase from "pocketbase";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { type FakeClaude, message, startFakeClaude } from "./helpers/fakeClaude";
import { client, startServer, type TestServer } from "./helpers/server";

const photo = "/9j/4AAQSkZJRg==";
const lemon = { scientificName: "Citrus limon", commonName: "Llimoner", confidence: "high", reason: "Fruits grocs" };
const orange = { scientificName: "Citrus sinensis", commonName: "Taronger", confidence: "low", reason: "Fulla semblant" };

let claude: FakeClaude;
let server: TestServer;
let pb: PocketBase;
let users = 0;

beforeAll(async () => {
  claude = await startFakeClaude();
  server = await startServer({ ANTHROPIC_BASE_URL: claude.url, ANTHROPIC_API_KEY: "test-key" });
});
afterAll(async () => {
  await server.stop();
  await claude.stop();
});
beforeEach(async () => {
  claude.reset();
  pb = await server.signUp(`u${++users}@x.test`);
});

function identify(user: PocketBase, image: unknown = photo, locale = "ca") {
  return user.send("/api/badiu/identify", { method: "POST", body: { image, locale } });
}

function failsWith(status: number, code: string) {
  return { status, response: { data: { ai: { code } } } };
}

function usageOf(user: PocketBase) {
  return server.admin.collection("ai_usage").getFullList({ filter: `user = "${user.authStore.record!.id}"` });
}

it("sends the photo to Claude and returns candidates", async () => {
  claude.reply(message({ isPlant: true, candidates: [lemon] }));
  expect(await identify(pb)).toEqual({ isPlant: true, candidates: [lemon] });

  const [request] = claude.requests;
  expect(request).toMatchObject({
    path: "/v1/messages",
    model: "claude-opus-5-6",
    max_tokens: 16000,
    fallbacks: "default",
    output_config: { effort: "medium", format: { type: "json_schema" } },
    headers: {
      "x-api-key": "test-key",
      "anthropic-version": "2026-10-21",
      "anthropic-beta": "server-side-fallback-2026-07-01",
    },
  });
  expect(request.messages[0].content[0]).toEqual({
    type: "image",
    source: { type: "base64", media_type: "image/jpeg", data: photo },
  });
});

it("asks for names in the language of the app", async () => {
  claude.reply(message({ isPlant: true, candidates: [lemon] }));
  claude.reply(message({ isPlant: true, candidates: [lemon] }));
  await identify(pb, photo, "ca");
  await identify(pb, photo, "es");
  const texts = claude.requests.map((request) => request.messages[0].content[1].text);
  expect(texts[0]).toContain("Catalan");
  expect(texts[1]).toContain("Spanish");
});

it("returns no candidates when isPlant is false", async () => {
  claude.reply(message({ isPlant: false, candidates: [lemon] }));
  expect(await identify(pb)).toEqual({ isPlant: false, candidates: [] });
});

it("treats a plant without candidates as not identified", async () => {
  claude.reply(message({ isPlant: true, candidates: [] }));
  expect(await identify(pb)).toEqual({ isPlant: false, candidates: [] });
});

it("keeps only the first 3 candidates", async () => {
  claude.reply(message({ isPlant: true, candidates: [lemon, orange, orange, orange] }));
  expect((await identify(pb)).candidates).toEqual([lemon, orange, orange]);
});

it("needs a signed-in user", async () => {
  await expect(identify(client(server.url))).rejects.toMatchObject({ status: 401 });
  expect(claude.requests).toHaveLength(0);
});

it.each([["empty", ""], ["missing", undefined], ["not a JPEG", "iVBORw0KGgo="]])(
  "rejects an image that is %s",
  async (_name, image) => {
    const body = { image, locale: "ca" };
    await expect(pb.send("/api/badiu/identify", { method: "POST", body })).rejects.toMatchObject(
      failsWith(400, "invalid_image"),
    );
    expect(claude.requests).toHaveLength(0);
  },
);

describe("when Claude does not answer correctly", () => {
  it("retries once after schema_enforcement_failed", async () => {
    claude.reply(message("{", "schema_enforcement_failed"));
    claude.reply(message({ isPlant: true, candidates: [lemon] }));
    expect((await identify(pb)).candidates).toEqual([lemon]);
    expect(claude.requests).toHaveLength(2);
    expect(await usageOf(pb)).toMatchObject([{ status: "ok", inputTokens: 2400, outputTokens: 600 }]);
  });

  it("stops after the second schema_enforcement_failed", async () => {
    claude.reply(message("{", "schema_enforcement_failed"));
    claude.reply(message("{", "schema_enforcement_failed"));
    await expect(identify(pb)).rejects.toMatchObject(failsWith(502, "ai_unavailable"));
    expect(claude.requests).toHaveLength(2);
  });

  it("returns ai_declined after stop_reason refusal", async () => {
    claude.reply(message("", "refusal"));
    await expect(identify(pb)).rejects.toMatchObject(failsWith(502, "ai_declined"));
  });

  it("returns ai_unavailable after max_tokens", async () => {
    claude.reply(message('{"isPlant": tr', "max_tokens"));
    await expect(identify(pb)).rejects.toMatchObject(failsWith(502, "ai_unavailable"));
  });

  it("returns ai_unavailable after HTTP 529", async () => {
    claude.reply({ type: "error", error: { type: "overloaded_error", message: "Overloaded" } }, 529);
    await expect(identify(pb)).rejects.toMatchObject(failsWith(502, "ai_unavailable"));
  });

  it("returns ai_unavailable when there is no connection", async () => {
    const offline = await startServer({ ANTHROPIC_BASE_URL: "http://127.0.0.1:9", ANTHROPIC_API_KEY: "test-key" });
    try {
      const user = await offline.signUp("a@x.test");
      await expect(identify(user)).rejects.toMatchObject(failsWith(502, "ai_unavailable"));
    } finally {
      await offline.stop();
    }
  });
});

describe("daily limit", () => {
  async function limit(user: PocketBase, aiDailyLimit: number) {
    await server.admin.collection("users").update(user.authStore.record!.id, { aiDailyLimit });
  }

  it("stops at the daily limit", async () => {
    await limit(pb, 1);
    claude.reply(message({ isPlant: true, candidates: [lemon] }));
    await identify(pb);
    await expect(identify(pb)).rejects.toMatchObject(failsWith(429, "ai_limit_reached"));
    expect(claude.requests).toHaveLength(1);
  });

  it("counts parallel requests", async () => {
    await limit(pb, 1);
    for (let i = 0; i < 4; i++) claude.reply(message({ isPlant: true, candidates: [lemon] }));
    const results = await Promise.allSettled([identify(pb), identify(pb), identify(pb), identify(pb)]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
  });

  it("does not count failed requests", async () => {
    await limit(pb, 1);
    claude.reply({ error: {} }, 529);
    claude.reply(message({ isPlant: true, candidates: [lemon] }));
    await expect(identify(pb)).rejects.toMatchObject({ status: 502 });
    expect((await identify(pb)).isPlant).toBe(true);
  });

  it("does not count the requests of other users or of yesterday", async () => {
    await limit(pb, 1);
    const other = await server.signUp(`other${users}@x.test`);
    claude.reply(message({ isPlant: true, candidates: [lemon] }));
    await identify(other);
    const old = await server.admin
      .collection("ai_usage")
      .create({ user: pb.authStore.record!.id, kind: "identify", status: "ok" });
    await expect(identify(pb)).rejects.toMatchObject({ status: 429 });
    const yesterday = new Date(Date.now() - 24 * 3600 * 1000).toISOString().replace("T", " ");
    server.sql(`UPDATE ai_usage SET created = '${yesterday}' WHERE id = '${old.id}'`);
    claude.reply(message({ isPlant: true, candidates: [lemon] }));
    expect((await identify(pb)).isPlant).toBe(true);
  });

  it("records tokens and status in ai_usage", async () => {
    claude.reply(message({ isPlant: true, candidates: [lemon] }));
    await identify(pb);
    claude.reply(message("", "refusal"));
    await identify(pb).catch(() => {});
    expect(await usageOf(pb)).toMatchObject([
      { kind: "identify", status: "ok", inputTokens: 1200, outputTokens: 300 },
      { kind: "identify", status: "failed", inputTokens: 1200, outputTokens: 300 },
    ]);
  });
});
