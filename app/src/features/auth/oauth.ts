import * as WebBrowser from "expo-web-browser";

import { CodedError } from "@/lib/errors";
import { pb } from "@/lib/pocketbase";

export const PROVIDERS = { google: "Google", apple: "Apple" };
export type ProviderName = keyof typeof PROVIDERS;

// The user closed the page of Apple or Google.
const CANCELLED = ["user_cancelled_authorize", "access_denied"];

const users = () => pb.collection("users");

/** The providers that are set up on the server, and that the app knows. */
export async function listProviders() {
  const { oauth2 } = await users().listAuthMethods();
  return oauth2.providers.map(({ name }) => name).filter((name): name is ProviderName => name in PROVIDERS);
}

/** Signs in with Google or Apple in a browser. A new user needs the invite code. */
export async function signInWithProvider(name: ProviderName, inviteCode = ""): Promise<"signedIn" | "cancelled"> {
  const { oauth2 } = await users().listAuthMethods();
  const provider = oauth2.providers.find((item) => item.name === name);
  if (!provider) throw new CodedError("oauth_failed");

  const redirectUrl = pb.buildURL("/api/badiu/oauth-callback");
  const result = await WebBrowser.openAuthSessionAsync(
    provider.authURL + encodeURIComponent(redirectUrl),
    "badiu://oauth",
  );
  if (result.type !== "success") return "cancelled";

  const answer = new URL(result.url).searchParams;
  if (CANCELLED.includes(answer.get("error") ?? "")) return "cancelled";
  const code = answer.get("code");
  // Another app or page can open the link of badiu, so accept only the answer to this request.
  if (!code || answer.get("state") !== provider.state) throw new CodedError("oauth_failed");

  const createData = { inviteCode: inviteCode.trim() };
  await users().authWithOAuth2Code(name, code, provider.codeVerifier, redirectUrl, createData);
  return "signedIn";
}
