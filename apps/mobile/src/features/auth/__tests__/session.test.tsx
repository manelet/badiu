import { act, screen } from "expo-router/testing-library";
import * as SecureStore from "expo-secure-store";

import { pb } from "@/lib/pocketbase";
import { queryClient } from "@/lib/queryClient";
import { press, saveSession, start, type } from "@/test/app";
import { fakeServer, list, sent, token, user } from "@/test/server";

const USERS = "/api/collections/users";
const REFRESH = `POST ${USERS}/auth-refresh`;
const SIGN_IN = "POST /api/collections/users/auth-with-password";
const SIGN_UP = "POST /api/collections/users/records";
const GARDENS = "GET /api/collections/gardens/records";

const gardens = () => ({ body: list([]) });

const startScreen = () => screen.findByRole("button", { name: "Entra amb el correu" });
const gardensScreen = () => screen.findByText(/Encara no tens cap jardí/);

it("shows sign-in when there is no saved session", async () => {
  fakeServer();
  await start();
  expect(await startScreen()).toBeOnTheScreen();
  expect(screen).toHavePathname("/sign-in");
});

it("shows the gardens screen when there is a saved session", async () => {
  await saveSession();
  fakeServer({ [REFRESH]: () => ({ body: { token: token(), record: user } }), [GARDENS]: gardens });
  await start();
  expect(await gardensScreen()).toBeOnTheScreen();
  expect(screen).toHavePathname("/");
});

it("returns to sign-in and clears cached data when the server answers 401 to authRefresh", async () => {
  await saveSession();
  queryClient.setQueryData(["gardens"], [{ id: "old" }]);
  fakeServer({ [REFRESH]: () => ({ status: 401, body: { status: 401, data: {} } }), [GARDENS]: gardens });
  await start();
  expect(await startScreen()).toBeOnTheScreen();
  expect(queryClient.getQueryData(["gardens"])).toBeUndefined();
  expect(await SecureStore.getItemAsync("pb_auth")).toBeFalsy();
});

it("returns to sign-in when the saved token is expired", async () => {
  await saveSession(token(-60));
  const { requests } = fakeServer();
  await start();
  expect(await startScreen()).toBeOnTheScreen();
  expect(sent(requests, "POST", `${USERS}/auth-refresh`)).toHaveLength(0);
});

it("returns to sign-in when a later request gets 401", async () => {
  await saveSession();
  const { routes } = fakeServer({ [REFRESH]: () => ({ body: { token: token(), record: user } }), [GARDENS]: gardens });
  await start();
  await gardensScreen();
  routes[GARDENS] = () => ({ status: 401, body: { status: 401, data: {} } });
  await act(async () => {
    await pb
      .collection("gardens")
      .getFullList()
      .catch(() => {});
  });
  expect(await startScreen()).toBeOnTheScreen();
});

it("stays signed in when authRefresh fails because the phone is offline", async () => {
  await saveSession();
  fakeServer({ [REFRESH]: () => "offline", [GARDENS]: () => "offline" });
  await start();
  expect(await screen.findByRole("button", { name: "Torna-ho a provar" })).toBeOnTheScreen();
  expect(await SecureStore.getItemAsync("pb_auth")).toContain(user.id);
});

it("signs in with email and password and saves the session", async () => {
  const { requests } = fakeServer({
    [SIGN_IN]: () => ({ body: { token: token(), record: user } }),
    [GARDENS]: gardens,
  });
  await start();
  await press("Entra amb el correu");
  await type("Correu electrònic", " a@x.test ");
  await type("Contrasenya", "secret-password");
  await press("Entra");
  expect(await gardensScreen()).toBeOnTheScreen();
  expect(sent(requests, "POST", `${USERS}/auth-with-password`)[0].body).toMatchObject({
    identity: "a@x.test",
    password: "secret-password",
  });
  expect(await SecureStore.getItemAsync("pb_auth")).toContain(user.id);
});

it("shows a message when the password is wrong", async () => {
  fakeServer({
    [SIGN_IN]: () => ({ status: 400, body: { status: 400, message: "Failed to authenticate.", data: {} } }),
  });
  await start();
  await press("Entra amb el correu");
  await type("Correu electrònic", "a@x.test");
  await type("Contrasenya", "wrong-password");
  await press("Entra");
  expect(await screen.findByText("El correu o la contrasenya no són correctes.")).toBeOnTheScreen();
});

async function fillSignUp(password = "secret-password") {
  await press("Crea un compte");
  await screen.findByLabelText("Codi d'invitació");
  await type("Nom", "Anna");
  await type("Correu electrònic", "a@x.test");
  await type("Contrasenya", password);
  await type("Codi d'invitació", "pati");
  await press("Crea el compte");
}

it("creates an account and signs in", async () => {
  const { requests } = fakeServer({
    [SIGN_UP]: () => ({ body: user }),
    [SIGN_IN]: () => ({ body: { token: token(), record: user } }),
    [GARDENS]: gardens,
  });
  await start();
  await fillSignUp();
  expect(await gardensScreen()).toBeOnTheScreen();
  expect(sent(requests, "POST", `${USERS}/records`)[0].body).toEqual({
    name: "Anna",
    email: "a@x.test",
    password: "secret-password",
    passwordConfirm: "secret-password",
    inviteCode: "pati",
  });
});

it("shows the invite code message when sign-up is rejected", async () => {
  fakeServer({
    [SIGN_UP]: () => ({ status: 400, body: { status: 400, data: { inviteCode: { code: "invalid_invite_code" } } } }),
  });
  await start();
  await fillSignUp();
  expect(await screen.findByText("El codi d'invitació no és correcte.")).toBeOnTheScreen();
});

it("asks for a longer password before it sends the form", async () => {
  const { requests } = fakeServer();
  await start();
  await fillSignUp("short");
  expect(await screen.findByText("La contrasenya ha de tenir 8 caràcters o més.")).toBeOnTheScreen();
  expect(sent(requests, "POST", `${USERS}/records`)).toHaveLength(0);
});

it("keeps the email form open when the password is wrong, so that the user can correct it", async () => {
  fakeServer({
    [SIGN_IN]: () => ({ status: 400, body: { status: 400, message: "Failed to authenticate.", data: {} } }),
  });
  await start();
  await press("Entra amb el correu");
  await type("Correu electrònic", "a@x.test");
  await type("Contrasenya", "wrong-password");
  await press("Entra");
  await screen.findByText("El correu o la contrasenya no són correctes.");
  expect(screen).toHavePathname("/email");
  expect(screen.getByLabelText("Correu electrònic")).toHaveDisplayValue("a@x.test");
});

it("asks for a password reset, and tells the user to write the email first", async () => {
  const { requests } = fakeServer({ "POST /api/collections/users/request-password-reset": () => ({ status: 204 }) });
  await start();
  await press("Entra amb el correu");
  await press("He oblidat la contrasenya");
  expect(await screen.findByText("Escriu primer el teu correu.")).toBeOnTheScreen();
  await type("Correu electrònic", "a@x.test");
  await press("He oblidat la contrasenya");
  expect(await screen.findByText(/rebràs un missatge/)).toBeOnTheScreen();
  expect(sent(requests, "POST", `${USERS}/request-password-reset`)[0].body).toEqual({ email: "a@x.test" });
});

it("signs out and removes the saved session", async () => {
  await saveSession();
  fakeServer({ [REFRESH]: () => ({ body: { token: token(), record: user } }), [GARDENS]: gardens });
  await start();
  await gardensScreen();
  await press("Configuració");
  await press("Tanca la sessió");
  expect(await startScreen()).toBeOnTheScreen();
  expect(await SecureStore.getItemAsync("pb_auth")).toBeFalsy();
});
