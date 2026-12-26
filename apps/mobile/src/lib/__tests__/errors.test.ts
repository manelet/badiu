import { ClientResponseError } from "pocketbase";

import { errorCode, errorText } from "@/lib/errors";

function failure(status: number, data: Record<string, unknown> = {}) {
  return new ClientResponseError({ status, response: { data } });
}

it("reads the code of the first field", () => {
  expect(errorCode(failure(400, { inviteCode: { code: "invalid_invite_code" } }))).toBe("invalid_invite_code");
  expect(errorCode(failure(429, { ai: { code: "ai_limit_reached" } }))).toBe("ai_limit_reached");
});

it("returns offline when there is no answer from the server", () => {
  expect(errorCode(failure(0))).toBe("offline");
});

it("returns unknown for other errors", () => {
  expect(errorCode(new Error("x"))).toBe("unknown");
  expect(errorCode(failure(500))).toBe("unknown");
  expect(errorCode(undefined)).toBe("unknown");
});

it("gives a text for each code, and a general text for a code that the app does not know", () => {
  expect(errorText(failure(400, { inviteCode: { code: "invalid_invite_code" } }))).toBe(
    "El codi d'invitació no és correcte.",
  );
  expect(errorText(failure(400, { name: { code: "validation_new_thing" } }))).toBe(errorText(new Error("x")));
});
