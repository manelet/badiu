import { act, fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";
import * as SecureStore from "expo-secure-store";

import { nativeAction } from "./native";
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

/** Presses a button of the app, or a control of the system with this name. */
export async function press(name: string | RegExp) {
  const action = await waitFor(() => {
    const button = screen.queryByRole("button", { name });
    if (button) return () => fireEvent.press(button);
    const native = nativeAction(name);
    if (native) return () => act(async () => native());
    throw new Error(`There is no button or native control with the name ${name}`);
  });
  await action();
}
