import { errorText, OfflineError } from "@/lib/errors";
import { pb } from "@/lib/pocketbase";
import { queryClient } from "@/lib/queryClient";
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

it.each(["no answer", "half an answer"] as const)("stops a request that gets %s, and says so", async (answer) => {
  fakeServer({ "GET /api/health": () => answer });
  const error = await pb.health.check().catch((reason) => reason);
  expect(errorText(error)).toBe("El servidor triga massa a respondre. Torna-ho a provar.");
});

it("does not wait for a slow server again without a request of the user", async () => {
  const { requests } = fakeServer({ "GET /api/health": () => "no answer" });
  await queryClient.fetchQuery({ queryKey: ["x"], queryFn: () => pb.health.check() }).catch(() => {});
  expect(requests).toHaveLength(1);
});

it("does not accept an answer that the connection cut", async () => {
  fakeServer({ "GET /api/health": () => "cut" });
  const answer = await pb.health.check().catch(errorText);
  expect(answer).toBe(errorText(new OfflineError()));
});

it("gives more time to the AI and to photos", async () => {
  const ok = () => ({ body: {} });
  fakeServer({ "GET /api/health": ok, "POST /api/badiu/species": ok, "POST /api/collections/x/records": ok });
  await pb.health.check();
  await pb.send("/api/badiu/species", { method: "POST" });
  await pb.collection("x").create(new FormData());
  expect(limits).toEqual([30_000, 100_000, 100_000]);
});
