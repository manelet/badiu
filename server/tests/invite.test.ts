import { afterEach, expect, it } from "vitest";
import { client, PASSWORD, startServer, type TestServer } from "./helpers/server";

let server: TestServer;
afterEach(() => server.stop());

function create(data: Record<string, unknown>) {
  return client(server.url)
    .collection("users")
    .create({ password: PASSWORD, passwordConfirm: PASSWORD, ...data });
}

const invalidCode = {
  status: 400,
  response: { data: { inviteCode: { code: "invalid_invite_code" } } },
};

it("rejects sign-up without the code", async () => {
  server = await startServer();
  await expect(create({ email: "a@x.test" })).rejects.toMatchObject(invalidCode);
});

it("rejects sign-up with a wrong code", async () => {
  server = await startServer();
  await expect(create({ email: "a@x.test", inviteCode: "terrat" })).rejects.toMatchObject(invalidCode);
});

it("accepts the code in any case and with spaces, and sets the limit on the server", async () => {
  server = await startServer();
  const user = await create({ email: "a@x.test", inviteCode: " Pati ", aiDailyLimit: 9999 });
  expect(user.aiDailyLimit).toBe(20);
});

it("rejects every sign-up when the server has no code configured", async () => {
  server = await startServer({ BADIU_INVITE_CODE: "" });
  await expect(create({ email: "a@x.test", inviteCode: "" })).rejects.toMatchObject(invalidCode);
});

it("lets the administrator create a user without a code", async () => {
  server = await startServer();
  const user = await server.admin
    .collection("users")
    .create({ email: "a@x.test", password: PASSWORD, passwordConfirm: PASSWORD });
  expect(user.aiDailyLimit).toBe(20);
});
