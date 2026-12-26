import { ClientResponseError } from "pocketbase";

import { isTextKey, t } from "@/i18n";

/** An error with a known code that does not come from the badiu server. */
export class CodedError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

/** A service other than the badiu server did not answer. */
export class OfflineError extends CodedError {
  constructor() {
    super("offline");
  }
}

/** The stable code of a server error: the first `response.data.*.code`, "timeout", "offline", or "unknown". */
export function errorCode(error: unknown): string {
  if (error instanceof CodedError) return error.code;
  if (!(error instanceof ClientResponseError)) return "unknown";
  const fields = Object.values(error.response?.data ?? {}) as { code?: string }[];
  const code = fields.find((field) => field?.code)?.code;
  if (code) return code;
  if (error.isAbort) return "timeout";
  return error.status === 0 ? "offline" : "unknown";
}

/** The text for the user. It never shows the message of the server, which is always in English. */
export function errorText(error: unknown): string {
  const key = `error_${errorCode(error)}`;
  return t(isTextKey(key) ? key : "error_unknown");
}
