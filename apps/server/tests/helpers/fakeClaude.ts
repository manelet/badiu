import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

export type FakeClaude = {
  url: string;
  /** Bodies of the requests that arrived, plus their headers. */
  requests: any[];
  /** Adds an answer to the queue. */
  reply(body: object, status?: number): void;
  /** Forgets old requests and unused answers. Call it before each test. */
  reset(): void;
  stop(): Promise<void>;
};

/** Takes the place of api.anthropic.com, so tests are free and repeatable. */
export async function startFakeClaude(): Promise<FakeClaude> {
  const requests: any[] = [];
  const queue: { body: object; status: number }[] = [];
  const server = createServer((request, response) => {
    let text = "";
    request.on("data", (chunk) => (text += chunk));
    request.on("end", () => {
      requests.push({ ...JSON.parse(text), path: request.url, headers: request.headers });
      const next = queue.shift() ?? { status: 500, body: { error: { message: "No reply in the queue" } } };
      response.writeHead(next.status, { "content-type": "application/json" });
      response.end(JSON.stringify(next.body));
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    requests,
    reply: (body, status = 200) => void queue.push({ body, status }),
    reset() {
      requests.length = 0;
      queue.length = 0;
    },
    stop: () => new Promise((done) => server.close(() => done())),
  };
}

/** A Messages API answer in the shape that the real API returns. */
export function message(data: unknown, stopReason = "end_turn") {
  return {
    id: "msg_test",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-6",
    content: [
      { type: "thinking", thinking: "", signature: "test" },
      { type: "text", text: typeof data === "string" ? data : JSON.stringify(data) },
    ],
    stop_reason: stopReason,
    stop_details: null,
    usage: { input_tokens: 1200, output_tokens: 300 },
  };
}
