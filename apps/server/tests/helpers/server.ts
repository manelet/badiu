import { execFile, spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";
import PocketBase from "pocketbase";

const run = promisify(execFile);
const root = resolve(import.meta.dirname, "../..");
const bin = process.env.POCKETBASE_BIN ?? join(root, ".bin/pocketbase");
const adminLogin = ["admin@badiu.test", "admin-password"] as const;

export const INVITE_CODE = "pati";
export const PASSWORD = "12345678";

export type TestServer = {
  url: string;
  admin: PocketBase;
  signUp(email: string): Promise<PocketBase>;
  /** Changes the database directly, for values that the API protects. */
  sql(statement: string): void;
  /** Starts again with the same data and other variables. */
  restart(env: Record<string, string>): Promise<TestServer>;
  stop(): Promise<void>;
};

export async function freePort(): Promise<number> {
  return new Promise((done, fail) => {
    const probe = createServer();
    probe.once("error", fail);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address() as { port: number };
      probe.close(() => done(port));
    });
  });
}

/** Without an administrator, PocketBase opens a setup page in the browser of this computer. */
export async function createAdmin(paths: string[], env: NodeJS.ProcessEnv = process.env) {
  await run(bin, ["superuser", "upsert", ...adminLogin, ...paths], { env });
}

export function client(url: string): PocketBase {
  return new PocketBase(url).autoCancellation(false);
}

/**
 * Another test file can take the port between freePort() and the start. So wait for
 * the message of this process, not for a health check, and try again when it exits.
 */
async function serve(paths: string[], options: { env: NodeJS.ProcessEnv }, attempts = 5) {
  const url = `http://127.0.0.1:${await freePort()}`;
  const child = spawn(bin, ["serve", `--http=${url.slice(7)}`, ...paths], options);
  let log = "";
  const started = await new Promise<boolean>((done) => {
    const read = (chunk: Buffer) => {
      log += chunk;
      if (log.includes(`Server started at ${url}`)) done(true);
    };
    child.stdout.on("data", read);
    child.stderr.on("data", read);
    child.once("exit", () => done(false));
  });
  if (started) return { url, child };
  if (attempts > 1 && log.includes("address already in use")) return serve(paths, options, attempts - 1);
  throw new Error(`PocketBase did not start:\n${log}`);
}

/** Starts a real PocketBase with our hooks and migrations. The database is empty, unless it gets a folder. */
export async function startServer(env: Record<string, string> = {}, savedDir?: string): Promise<TestServer> {
  const dir = savedDir ?? (await mkdtemp(join(tmpdir(), "badiu-pb-")));
  const paths = [
    `--dir=${dir}`,
    `--hooksDir=${join(root, "pb_hooks")}`,
    `--migrationsDir=${join(root, "pb_migrations")}`,
    "--automigrate=false",
    // A restart after a file change would stop the server in the middle of a test.
    "--hooksWatch=false",
  ];
  const options = { env: { ...process.env, BADIU_INVITE_CODE: INVITE_CODE, ...env } };
  await createAdmin(paths, options.env);

  const { url, child } = await serve(paths, options);
  const exit = async () => {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const exited = new Promise((done) => child.once("exit", done));
    child.kill();
    await exited;
  };

  const admin = client(url);
  await admin.collection("_superusers").authWithPassword(...adminLogin);

  return {
    url,
    admin,
    async restart(changes) {
      await exit();
      return startServer(changes, dir);
    },
    async stop() {
      await exit();
      await rm(dir, { recursive: true, force: true });
    },
    sql(statement) {
      const db = new DatabaseSync(join(dir, "data.db"));
      db.exec(`PRAGMA busy_timeout = 5000; ${statement}`);
      db.close();
    },
    async signUp(email) {
      const pb = client(url);
      await pb.collection("users").create({
        email,
        password: PASSWORD,
        passwordConfirm: PASSWORD,
        inviteCode: INVITE_CODE,
      });
      await pb.collection("users").authWithPassword(email, PASSWORD);
      return pb;
    },
  };
}
