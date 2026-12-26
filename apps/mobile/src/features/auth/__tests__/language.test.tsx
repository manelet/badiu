import { fireEvent, screen } from "expo-router/testing-library";
import { reloadAppAsync } from "expo";
import * as SecureStore from "expo-secure-store";

import { press, start, startSignedIn } from "@/test/app";
import { fakeServer, list } from "@/test/server";

const language = (name: string) => screen.findByRole("radio", { name });

async function openSettings() {
  await startSignedIn({ "GET /api/collections/gardens/records": () => ({ body: list([]) }) });
  await press("Configuració");
}

beforeEach(() => jest.mocked(reloadAppAsync).mockClear());

it("shows the language of the phone as the chosen one in the settings", async () => {
  await openSettings();
  expect(await language("Català")).toBeChecked();
  expect(await language("Castellano")).not.toBeChecked();
  expect(await language("English")).not.toBeChecked();
});

it("saves another language and starts the app again", async () => {
  await openSettings();
  await fireEvent.press(await language("English"));
  expect(await SecureStore.getItemAsync("language")).toBe("en");
  expect(reloadAppAsync).toHaveBeenCalledTimes(1);
});

it("does nothing when the user presses the current language", async () => {
  await openSettings();
  await fireEvent.press(await language("Català"));
  expect(reloadAppAsync).not.toHaveBeenCalled();
});

it("offers the languages before sign-in", async () => {
  fakeServer();
  await start();
  expect(await screen.findByLabelText("Idioma: Català")).toBeOnTheScreen();
  await press("Castellano");
  expect(await SecureStore.getItemAsync("language")).toBe("es");
  expect(reloadAppAsync).toHaveBeenCalledTimes(1);
});
