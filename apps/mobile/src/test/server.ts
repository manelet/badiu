import { queryClient } from "@/lib/queryClient";

/** "no answer" and "half an answer" wait for the time limit. "cut" loses the connection in the middle. */
type Answer = { status?: number; body?: unknown } | "offline" | "no answer" | "half an answer" | "cut";
export type FakeRequest = { method: string; path: string; query: URLSearchParams; body: any; headers: Headers };
type Handler = (request: FakeRequest) => Answer | Promise<Answer>;

const headers = { "content-type": "application/json" };

/** An answer with a body that stops after the first characters. */
function partOfAnswer(failure: Promise<never>) {
  const body = new ReadableStream({
    async start(controller) {
      controller.enqueue(new TextEncoder().encode('{"items":['));
      await failure.catch((error) => controller.error(error));
    },
  });
  return new Response(body, { status: 200, headers });
}

/**
 * Takes the place of the badiu server at the network level, so tests use the real PocketBase SDK.
 * The errors are those of the Expo fetch on iOS and Android. They have no special name after a time limit.
 */
export function fakeServer(routes: Record<string, Handler> = {}) {
  const requests: FakeRequest[] = [];
  globalThis.fetch = jest.fn(async (input: any, init: any = {}) => {
    const url = new URL(String(input));
    const request: FakeRequest = {
      method: init.method ?? "GET",
      path: url.pathname,
      query: url.searchParams,
      body: typeof init.body === "string" ? JSON.parse(init.body) : init.body,
      headers: new Headers(init.headers),
    };
    requests.push(request);
    const handler = routes[`${request.method} ${request.path}`];
    if (!handler) throw new Error(`The test has no answer for ${request.method} ${request.path}`);
    const answer = await handler(request);
    if (answer === "offline") throw new Error("fetch failed: The Internet connection appears to be offline.");
    if (answer === "cut") return partOfAnswer(Promise.reject(new Error("unexpected end of stream")));
    if (answer === "no answer" || answer === "half an answer") {
      const stopped = new Promise<never>((_resolve, reject) => {
        init.signal?.addEventListener("abort", () => reject(new Error("fetch failed: Fetch request has been canceled")));
      });
      return answer === "no answer" ? stopped : partOfAnswer(stopped);
    }
    const { status = 200, body = {} } = answer;
    return new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers,
    });
  }) as typeof fetch;
  return { requests, routes };
}

export function sent(requests: FakeRequest[], method: string, path: string) {
  return requests.filter((request) => request.method === method && request.path === path);
}

export const user = {
  id: "user00000000001",
  collectionId: "_pb_users_auth_",
  collectionName: "users",
  email: "a@x.test",
  name: "Anna",
};

/** A token that is valid for one hour. The app reads only the expiry time. */
export function token(expiresIn = 3600) {
  const part = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, "");
  return `${part({ alg: "HS256" })}.${part({ id: user.id, exp: Math.floor(Date.now() / 1000) + expiresIn })}.x`;
}

export function list(items: object[]) {
  return { page: 1, perPage: 500, totalItems: -1, totalPages: -1, items };
}

// Tests must not wait between attempts, and an old request must not reach the next test.
const { queries, ...defaults } = queryClient.getDefaultOptions();
queryClient.setDefaultOptions({ ...defaults, queries: { ...queries, retryDelay: 0 } });
afterEach(() => queryClient.clear());
