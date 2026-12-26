import * as ImagePicker from "expo-image-picker";
import { fireEvent, screen, waitFor } from "expo-router/testing-library";
import { useReducedMotion } from "react-native-reanimated";

import { press, startSignedIn, type } from "@/test/app";
import { garden, plant, species } from "@/test/data";
import { chosen } from "@/test/native";
import { addedPhoto, PHOTOS, PLANT, PLANTS, plantServer } from "@/test/plantServer";
import { sent } from "@/test/server";

const IDENTIFY = "/api/badiu/identify";
const ADD = `/plants/add?gardenId=${garden.id}`;
const camera = jest.mocked(ImagePicker.launchCameraAsync);

const lemon = {
  scientificName: "Citrus limon",
  commonName: "Llimoner",
  confidence: "high",
  reason: "Té fulles brillants i fruits grocs.",
};
const orange = {
  scientificName: "Citrus sinensis",
  commonName: "Taronger",
  confidence: "low",
  reason: "Les fulles s'hi assemblen.",
};
const found = () => ({ body: { isPlant: true, candidates: [lemon, orange] } });
const aiError = (status: number, code: string) => () => ({ status, body: { status, data: { ai: { code } } } });

beforeEach(() => {
  jest.clearAllMocks();
  camera.mockResolvedValue({ canceled: false, assets: [{ uri: "file:///4000x3000.heic" }] } as never);
});

function open(identify: () => unknown, changes: object = {}, url = ADD) {
  return startSignedIn({ ...plantServer(), [`POST ${IDENTIFY}`]: identify as never, ...changes }, url);
}

async function expectEmptyFormWithPhoto() {
  await waitFor(() => expect(screen).toHavePathname("/plants/new"));
  expect(await screen.findByLabelText("Nom de la planta")).toHaveDisplayValue("");
  expect(screen.getByLabelText("Nom científic")).toHaveDisplayValue("");
  expect(screen.getByLabelText("La teva foto")).toBeOnTheScreen();
}

it("goes from a photo to a saved plant with one tap on its name", async () => {
  const { requests } = await open(found, {}, "/");
  await press("Afegeix una planta");
  await press("Fes una foto");
  expect(await screen.findByText(lemon.reason)).toBeOnTheScreen();
  expect(sent(requests, "POST", IDENTIFY)[0].body).toEqual({ image: "/9j/1024x768", locale: "ca" });

  await press(/^Llimoner/);
  await waitFor(() => expect(screen).toHavePathname(`/plants/${plant.id}`));
  expect(sent(requests, "POST", PLANTS).map(({ body }) => body)).toEqual([
    {
      garden: garden.id,
      nickname: "Llimoner",
      scientificName: "Citrus limon",
      placement: "pot",
      potLitres: 0,
      sun: "full",
      rainExposed: true,
      plantedAt: "",
      notes: "",
    },
  ]);
  expect(await screen.findByText("Ja és al teu badiu")).toBeOnTheScreen();
  expect(await screen.findByText("Arbre fruiter.")).toBeOnTheScreen();
  expect(await sent(requests, "POST", PHOTOS)[0].body.get("image").text()).toBe("file:///1600x1200.jpg");
  const changes = sent(requests, "PATCH", PLANT).map((request) => request.body);
  expect(changes).toHaveLength(2);
  expect(changes).toContainEqual({ avatar: addedPhoto.id });
  expect(changes).toContainEqual({ species: species.id });
});

it("opens the flowers first, and then shows the names", async () => {
  jest.mocked(useReducedMotion).mockReturnValue(false);
  await open(found);
  await press("Fes una foto");
  expect(await screen.findByText("Estem mirant quina planta és. Pot trigar mig minut.")).toBeOnTheScreen();
  expect(await screen.findByText(lemon.reason, {}, { timeout: 3000 })).toBeOnTheScreen();
  jest.mocked(useReducedMotion).mockReturnValue(true);
});

it("saves one plant when the user taps two names quickly", async () => {
  let answer = () => {};
  const server = plantServer();
  const save = server[`POST ${PLANTS}`];
  const slow = (request: never) => new Promise((done) => (answer = () => done(save(request))));
  const { requests } = await open(found, { [`POST ${PLANTS}`]: slow });
  await press("Fes una foto");
  await press(/^Llimoner/);
  await fireEvent.press(screen.getByRole("button", { name: /^Taronger/ }));
  await fireEvent.press(screen.getByRole("button", { name: /^Llimoner/ }));
  answer();
  await waitFor(() => expect(screen).toHavePathname(`/plants/${plant.id}`));
  expect(sent(requests, "POST", PLANTS)).toHaveLength(1);
});

it("keeps the photo and the names when the save fails, and saves with another tap", async () => {
  const server = plantServer();
  const { routes, requests } = await open(found, { [`POST ${PLANTS}`]: () => "offline" });
  await press("Fes una foto");
  await press(/^Llimoner/);
  expect(await screen.findByText(/No hi ha connexió/)).toBeOnTheScreen();
  expect(screen.getByLabelText("La teva foto")).toBeOnTheScreen();
  expect(sent(requests, "POST", PHOTOS)).toHaveLength(0);
  Object.assign(routes, server);
  await press(/^Llimoner/);
  await waitFor(() => expect(screen).toHavePathname(`/plants/${plant.id}`));
  expect(sent(requests, "POST", IDENTIFY)).toHaveLength(1);
});

it("cuts a name that is too long for the server", async () => {
  const long = { ...lemon, commonName: "a".repeat(100), scientificName: "b".repeat(130) };
  const { requests } = await open(() => ({ body: { isPlant: true, candidates: [long] } }));
  await press("Fes una foto");
  await press(/^aaa/);
  await waitFor(() => expect(sent(requests, "POST", PLANTS)).toHaveLength(1));
  const { nickname, scientificName } = sent(requests, "POST", PLANTS)[0].body;
  expect([nickname.length, scientificName.length]).toEqual([80, 120]);
});

describe("the two questions after the save", () => {
  async function openSaved(changes: object = {}) {
    const server = await open(found, changes);
    await press("Fes una foto");
    await press(/^Llimoner/);
    await screen.findByText("Ja és al teu badiu");
    const answers = () =>
      sent(server.requests, "PATCH", PLANT)
        .map(({ body }) => body)
        .filter((body) => body.placement || body.sun);
    return { ...server, answers };
  }

  it("start with the default values, and each answer saves itself", async () => {
    const { answers } = await openSaved();
    expect(chosen("On és?")).toBe("En un test");
    expect(chosen("Quant sol hi toca?")).toBe("Sol ple");
    await press("A terra");
    await waitFor(() => expect(chosen("On és?")).toBe("A terra"));
    await waitFor(() => expect(answers()).toEqual([{ placement: "ground", potLitres: 0 }]));
    await press("Mig sol");
    await waitFor(() => expect(answers()).toHaveLength(2));
    expect(answers()[1]).toEqual({ sun: "partial" });
    expect(chosen("On és?")).toBe("A terra");
    await waitFor(() => expect(chosen("Quant sol hi toca?")).toBe("Mig sol"));
  });

  it("go back to the saved value and show the error when an answer is not saved", async () => {
    const { routes } = await openSaved();
    await waitFor(() => expect(screen.getByText("Arbre fruiter.")).toBeOnTheScreen());
    const save = routes[`PATCH ${PLANT}`];
    routes[`PATCH ${PLANT}`] = () => "offline";
    await press("Ombra");
    expect(await screen.findByText(/No hi ha connexió/)).toBeOnTheScreen();
    expect(chosen("Quant sol hi toca?")).toBe("Sol ple");
    routes[`PATCH ${PLANT}`] = save;
    await press("Ombra");
    await waitFor(() => expect(screen.queryByText(/No hi ha connexió/)).toBeNull());
    expect(chosen("Quant sol hi toca?")).toBe("Ombra");
  });

  it("are not on the screen of an older plant", async () => {
    await open(found, {}, `/plants/${plant.id}`);
    expect(await screen.findByText(plant.nickname)).toBeOnTheScreen();
    expect(chosen("On és?")).toBeUndefined();
    expect(screen.queryByText("Ja és al teu badiu")).toBeNull();
  });
});

it("says how sure it is about each plant", async () => {
  await open(found);
  await press("Fes una foto");
  expect(await screen.findByRole("button", { name: "Llimoner, Citrus limon, força segur" })).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "Taronger, Citrus sinensis, poc segur" })).toBeOnTheScreen();
});

it("offers 'none of these', which opens an empty form with the photo", async () => {
  await open(found);
  await press("Fes una foto");
  await press("Cap d'aquestes");
  await expectEmptyFormWithPhoto();
});

it("says that no plant was found and offers another photo or manual entry", async () => {
  const { routes, requests } = await open(() => ({ body: { isPlant: false, candidates: [] } }));
  await press("Fes una foto");
  expect(await screen.findByText(/No hi hem sabut veure cap planta/)).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "Escriu les dades a mà" })).toBeEnabled();
  routes[`POST ${IDENTIFY}`] = found;
  camera.mockResolvedValue({ canceled: false, assets: [{ uri: "file:///3000x3000.heic" }] } as never);
  await press("Fes una foto");
  expect(await screen.findByRole("button", { name: /^Llimoner/ })).toBeOnTheScreen();
  expect(sent(requests, "POST", IDENTIFY)).toHaveLength(2);
});

it("keeps the photo and offers 'try again' when offline", async () => {
  const { routes, requests } = await open(() => "offline");
  await press("Fes una foto");
  expect(await screen.findByText(/No hi ha connexió/)).toBeOnTheScreen();
  expect(screen.getByLabelText("La teva foto")).toBeOnTheScreen();
  routes[`POST ${IDENTIFY}`] = found;
  await press("Torna-ho a provar");
  expect(await screen.findByRole("button", { name: /^Llimoner/ })).toBeOnTheScreen();
  const [first, second] = sent(requests, "POST", IDENTIFY);
  expect(second.body).toEqual(first.body);
  expect(camera).toHaveBeenCalledTimes(1);
});

it("offers manual entry with the photo when the daily limit is reached", async () => {
  const { requests } = await open(aiError(429, "ai_limit_reached"));
  await press("Fes una foto");
  expect(await screen.findByText(/Has arribat al límit/)).toBeOnTheScreen();
  expect(screen.queryByRole("button", { name: "Torna-ho a provar" })).toBeNull();
  await press("Escriu les dades a mà");
  await expectEmptyFormWithPhoto();
  await type("Nom de la planta", "Alfàbrega");
  await press("Desa");
  await waitFor(() => expect(sent(requests, "POST", PHOTOS)).toHaveLength(1));
});

it("keeps the plant when the photo upload fails, and offers to upload again", async () => {
  const server = plantServer();
  const { routes, requests } = await open(found, { [`POST ${PHOTOS}`]: () => "offline" });
  await press("Fes una foto");
  await press(/^Llimoner/);
  await waitFor(() => expect(screen).toHavePathname(`/plants/${plant.id}`));
  expect(await screen.findByText(/No hi ha connexió/)).toBeOnTheScreen();
  Object.assign(routes, { [`POST ${PHOTOS}`]: server[`POST ${PHOTOS}`] });
  await press("Torna a enviar la foto");
  await waitFor(() =>
    expect(sent(requests, "PATCH", PLANT).map(({ body }) => body)).toContainEqual({ avatar: addedPhoto.id }),
  );
  expect(sent(requests, "POST", PLANTS)).toHaveLength(1);
});

it("opens an empty form without a photo", async () => {
  await open(found);
  await press("Escriu les dades a mà");
  await waitFor(() => expect(screen).toHavePathname("/plants/new"));
  expect(await screen.findByLabelText("Nom de la planta")).toHaveDisplayValue("");
  expect(screen.queryByLabelText("La teva foto")).toBeNull();
});
