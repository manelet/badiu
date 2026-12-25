import { ClientResponseError } from "pocketbase";

import { isTextKey, t } from "@/i18n";

/** A service other than the badiu server did not answer. */
export class OfflineError extends Error {}

/** The stable code of a server error: the first `response.data.*.code`, "offline", or "unknown". */
export function errorCode(error: unknown): string {
  if (error instanceof OfflineError) return "offline";
  if (!(error instanceof ClientResponseError)) return "unknown";
  const fields = Object.values(error.response?.data ?? {}) as { code?: string }[];
  const code = fields.find((field) => field?.code)?.code;
  if (code) return code;
  return error.status === 0 ? "offline" : "unknown";
}

/** The text for the user. It never shows the message of the server, which is always in English. */
export function errorText(error: unknown): string {
  const key = `error_${errorCode(error)}`;
  return t(isTextKey(key) ? key : "error_unknown");
}
