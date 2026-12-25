import * as ImagePicker from "expo-image-picker";
import { screen, waitFor } from "expo-router/testing-library";

import { press, startSignedIn, type } from "@/test/app";
import { garden, plant, species } from "@/test/data";
import { addedPhoto, PHOTOS, PLANT, PLANTS, plantServer } from "@/test/plantServer";
import { sent } from "@/test/server";

const IDENTIFY = "/api/badiu/identify";
const FROM_PHOTO = `/plants/from-photo?gardenId=${garden.id}`;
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

function open(identify: () => unknown, changes: object = {}, url = FROM_PHOTO) {
  return startSignedIn({ ...plantServer(), [`POST ${IDENTIFY}`]: identify as never, ...changes }, url);
}

function expectEmptyFormWithPhoto() {
  expect(screen.getByLabelText("Nom de la planta")).toHaveDisplayValue("");
  expect(screen.getByLabelText("Nom científic")).toHaveDisplayValue("");
  expect(screen.getByLabelText("La teva foto")).toBeOnTheScreen();
}

it("goes from photo to saved plant with one confirmation", async () => {
  const { requests } = await open(found, {}, "/");
  await press("Afegeix una planta");
  await press("Fes una foto");
  expect(await screen.findByText(lemon.reason)).toBeOnTheScreen();
  expect(sent(requests, "POST", IDENTIFY)[0].body).toEqual({ image: "/9j/1024x768", locale: "ca" });

  await press(/^Llimoner/);
  expect(screen.getByLabelText("Nom de la planta")).toHaveDisplayValue("Llimoner");
  expect(screen.getByLabelText("Nom científic")).toHaveDisplayValue("Citrus limon");
  await press("Desa");

  await waitFor(() => expect(screen).toHavePathname(`/plants/${plant.id}`));
  expect(await screen.findByLabelText("Foto de Llimoner")).toBeOnTheScreen();
  expect(await screen.findByText("Arbre fruiter.")).toBeOnTheScreen();
  expect(sent(requests, "POST", PLANTS)[0].body).toMatchObject({ garden: garden.id, nickname: "Llimoner" });
  expect(await sent(requests, "POST", PHOTOS)[0].body.get("image").text()).toBe("file:///1600x1200.jpg");
  const changes = sent(requests, "PATCH", PLANT).map((request) => request.body);
  expect(changes).toHaveLength(2);
  expect(changes).toContainEqual({ avatar: addedPhoto.id });
  expect(changes).toContainEqual({ species: species.id });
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
  expectEmptyFormWithPhoto();
});

it("says that no plant was found and offers another photo or manual entry", async () => {
  const { routes, requests } = await open(() => ({ body: { isPlant: false, candidates: [] } }));
  await press("Fes una foto");
  expect(await screen.findByText(/No hi hem sabut veure cap planta/)).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "Escriu les dades a mà" })).toBeEnabled();
  routes[`POST ${IDENTIFY}`] = found;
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
  expectEmptyFormWithPhoto();
  await type("Nom de la planta", "Alfàbrega");
  await press("Desa");
  await waitFor(() => expect(sent(requests, "POST", PHOTOS)).toHaveLength(1));
});

it("keeps the plant when the photo upload fails, and offers to upload again", async () => {
  const server = plantServer();
  const { routes, requests } = await open(found, { [`POST ${PHOTOS}`]: () => "offline" });
  await press("Fes una foto");
  await press(/^Llimoner/);
  await press("Desa");
  await waitFor(() => expect(screen).toHavePathname(`/plants/${plant.id}`));
  expect(await screen.findByText(/No hi ha connexió/)).toBeOnTheScreen();
  Object.assign(routes, { [`POST ${PHOTOS}`]: server[`POST ${PHOTOS}`] });
  await press("Torna a enviar la foto");
  await waitFor(() => expect(sent(requests, "PATCH", PLANT).map(({ body }) => body)).toContainEqual({ avatar: addedPhoto.id }));
  expect(sent(requests, "POST", PLANTS)).toHaveLength(1);
});

it("opens an empty form without a photo", async () => {
  await open(found);
  await press("Escriu les dades a mà");
  await waitFor(() => expect(screen).toHavePathname("/plants/new"));
  expect(await screen.findByLabelText("Nom de la planta")).toHaveDisplayValue("");
  expect(screen.queryByLabelText("La teva foto")).toBeNull();
});
