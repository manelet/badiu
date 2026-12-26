import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import PocketBase, { AsyncAuthStore } from "pocketbase";

const SESSION_KEY = "pb_auth";

/** In development, the server runs on the same computer as Metro. */
function serverUrl() {
  if (process.env.EXPO_PUBLIC_PB_URL) return process.env.EXPO_PUBLIC_PB_URL;
  const host = Constants.expoConfig?.hostUri?.split(":")[0] ?? "localhost";
  return `http://${host}:8190`;
}

export const pb = new PocketBase(
  serverUrl(),
  new AsyncAuthStore({
    save: (session) => SecureStore.setItemAsync(SESSION_KEY, session),
    clear: () => SecureStore.deleteItemAsync(SESSION_KEY),
  }),
);

// Without this, the SDK cancels parallel requests to the same collection.
pb.autoCancellation(false);

/**
 * Gets the complete answer before the SDK reads it. The SDK takes an answer that the connection cut
 * as a correct empty one, and it knows a time limit only by the message "Aborted".
 */
async function fetchAll(url: RequestInfo | URL, options?: RequestInit) {
  try {
    const response = await fetch(url, options);
    const text = await response.text();
    return new Response(text || null, { status: response.status, headers: response.headers });
  } catch (error) {
    throw options?.signal?.aborted ? new Error("Aborted") : error;
  }
}

// Without a limit, a request on a weak connection can wait without an end.
// The AI can need two attempts of 45 seconds, and a photo is slow to send on a mobile network.
pb.beforeSend = (url, options) => {
  const isSlow = url.includes("/api/badiu/") || options.body instanceof FormData;
  const signal = AbortSignal.timeout(isSlow ? 100_000 : 30_000);
  return { url, options: { ...options, signal, fetch: fetchAll } };
};

// The server answers 401 when the user is deleted or the token is no longer valid.
pb.afterSend = (response, data) => {
  if (response.status === 401) pb.authStore.clear();
  return data;
};

/** Reads the saved session. Afterwards, `pb.authStore.isValid` tells if there is one. */
export async function loadSession() {
  const saved = await SecureStore.getItemAsync(SESSION_KEY).catch(() => null);
  const { token, record } = saved ? JSON.parse(saved) : {};
  if (token) pb.authStore.save(token, record);
  if (!token || !pb.authStore.isValid) pb.authStore.clear();
}
