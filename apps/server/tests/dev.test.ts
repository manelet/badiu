import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createAdmin, freePort } from "./helpers/server";

let url: string;
let stop: () => Promise<void>;

// The other tests start PocketBase with their own options. This one uses the command of `pnpm server`.
beforeAll(async () => {
  const dir = await mkdtemp(join(tmpdir(), "badiu-dev-"));
  await createAdmin([`--dir=${dir}`]);
  const address = `127.0.0.1:${await freePort()}`;
  url = `http://${address}`;
  const child = spawn("sh", [resolve(import.meta.dirname, "../scripts/dev.sh")], {
    env: { ...process.env, BADIU_HTTP: address, BADIU_DATA: dir, BADIU_INVITE_CODE: "pati" },
  });
  const exited = new Promise<void>((done) => child.once("exit", () => done()));
  stop = async () => {
    child.kill();
    await exited;
    await rm(dir, { recursive: true, force: true });
  };
  await new Promise<void>((done, fail) => {
    let log = "";
    const read = (chunk: Buffer) => {
      log += chunk;
      if (log.includes(`Server started at ${url}`)) done();
    };
    child.stdout.on("data", read);
    child.stderr.on("data", read);
    child.once("exit", () => fail(new Error(log)));
  });
});
afterAll(() => stop());

it("has the collections of the migrations", async () => {
  const response = await fetch(`${url}/api/collections/gardens/records`);
  expect(response.status).toBe(200);
});

it("has the hooks, so nobody signs up without the invite code", async () => {
  const response = await fetch(`${url}/api/collections/users/records`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "a@x.test", password: "12345678", passwordConfirm: "12345678" }),
  });
  expect(response.status).toBe(400);
});
