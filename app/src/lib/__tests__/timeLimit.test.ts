import { errorText } from "@/lib/errors";
import { pb } from "@/lib/pocketbase";
import { fakeServer } from "@/test/server";

const realTimeout = AbortSignal.timeout;
let limits: number[];

// Uses a very short time in place of the real limit, and keeps the real limit.
beforeEach(() => {
  limits = [];
  jest.spyOn(AbortSignal, "timeout").mockImplementation((limit) => {
    limits.push(limit);
    return realTimeout.call(AbortSignal, 5);
  });
});

it("stops a request that gets no answer, and says so", async () => {
  fakeServer({ "GET /api/health": () => "no answer" });
  const error = await pb.health.check().catch((reason) => reason);
  expect(errorText(error)).toBe("El servidor triga massa a respondre. Torna-ho a provar.");
});

it("gives more time to the AI and to photos", async () => {
  const ok = () => ({ body: {} });
  fakeServer({ "GET /api/health": ok, "POST /api/badiu/species": ok, "POST /api/collections/x/records": ok });
  await pb.health.check();
  await pb.send("/api/badiu/species", { method: "POST" });
  await pb.collection("x").create(new FormData());
  expect(limits).toEqual([30_000, 100_000, 100_000]);
});
