import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import * as SecureStore from "expo-secure-store";

import { fakeServer, token, user } from "./server";

export async function saveSession(value = token()) {
  await SecureStore.setItemAsync("pb_auth", JSON.stringify({ token: value, record: user }));
}

/** Opens the complete app with its real routes. */
export async function start(initialUrl = "/") {
  await renderRouter("./src/app", { initialUrl });
}

/** Opens the app for a signed-in user. */
export async function startSignedIn(routes: Parameters<typeof fakeServer>[0], initialUrl = "/") {
  await saveSession();
  const server = fakeServer({
    "POST /api/collections/users/auth-refresh": () => ({ body: { token: token(), record: user } }),
    ...routes,
  });
  await start(initialUrl);
  return server;
}

export async function type(label: string, text: string) {
  await fireEvent.changeText(await screen.findByLabelText(label), text);
}

export async function press(name: string | RegExp) {
  await fireEvent.press(await screen.findByRole("button", { name }));
}
