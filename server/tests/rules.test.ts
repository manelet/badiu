import type PocketBase from "pocketbase";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { startServer, type TestServer } from "./helpers/server";

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

let server: TestServer;
let a: PocketBase;
let b: PocketBase;
let gardenA: string;
let gardenB: string;
let plantA: string;
let users = 0;

beforeAll(async () => {
  server = await startServer();
});
afterAll(() => server.stop());

beforeEach(async () => {
  a = await server.signUp(`a${++users}@x.test`);
  b = await server.signUp(`b${users}@x.test`);
  gardenA = await createGarden(a);
  gardenB = await createGarden(b);
  plantA = await createPlant(a, gardenA);
});

function userId(pb: PocketBase) {
  return pb.authStore.record!.id;
}

async function createGarden(pb: PocketBase, owner = userId(pb)) {
  const garden = await pb.collection("gardens").create({
    name: "Pati",
    owner,
    latitude: 41.45,
    longitude: 2.25,
    placeName: "Badalona",
    timezone: "Europe/Madrid",
  });
  return garden.id;
}

async function createPlant(pb: PocketBase, garden: string) {
  const plant = await pb.collection("plants").create({
    nickname: "Llimoner",
    garden,
    placement: "pot",
    potLitres: 7.5,
    sun: "full",
    rainExposed: true,
  });
  return plant.id;
}

async function createPhoto(pb: PocketBase, plant: string) {
  const image = new File([png], "photo.png", { type: "image/png" });
  const photo = await pb
    .collection("plant_photos")
    .create({ plant, image, takenAt: "2026-12-25 10:00:00Z" });
  return photo.id;
}

it("lets the owner read a plant with its fields", async () => {
  expect(await a.collection("plants").getOne(plantA)).toMatchObject({
    nickname: "Llimoner",
    placement: "pot",
    potLitres: 7.5,
    sun: "full",
    rainExposed: true,
  });
});

it("hides A's gardens, plants, and photos from B", async () => {
  const photo = await createPhoto(a, plantA);
  const ids = { gardens: gardenA, plants: plantA, plant_photos: photo };
  for (const [collection, id] of Object.entries(ids)) {
    const visible = await b.collection(collection).getFullList();
    expect(visible.map((record) => record.id)).not.toContain(id);
    await expect(b.collection(collection).getOne(id)).rejects.toMatchObject({ status: 404 });
    await expect(b.collection(collection).delete(id)).rejects.toMatchObject({ status: 404 });
  }
});

it("does not let A create a garden owned by B", async () => {
  await expect(createGarden(a, userId(b))).rejects.toMatchObject({ status: 400 });
});

it("does not let A give a garden to B", async () => {
  const update = a.collection("gardens").update(gardenA, { owner: userId(b) });
  await expect(update).rejects.toMatchObject({ status: 404 });
});

it("does not let B add a plant to A's garden", async () => {
  await expect(createPlant(b, gardenA)).rejects.toMatchObject({ status: 400 });
});

it("does not let B add a photo to A's plant", async () => {
  await expect(createPhoto(b, plantA)).rejects.toMatchObject({ status: 400 });
});

it("does not let A move a plant into B's garden", async () => {
  const move = a.collection("plants").update(plantA, { garden: gardenB });
  await expect(move).rejects.toMatchObject({ status: 404 });
});

it("lets A move a plant between their own gardens", async () => {
  const terrace = await createGarden(a);
  const moved = await a.collection("plants").update(plantA, { garden: terrace });
  expect(moved.garden).toBe(terrace);
});

it("does not let A use a photo of another plant as avatar", async () => {
  const other = await createPlant(a, gardenA);
  const photo = await createPhoto(a, other);
  const update = a.collection("plants").update(plantA, { avatar: photo });
  await expect(update).rejects.toMatchObject({ status: 404 });
});

it("does not let A change aiDailyLimit, but lets A change name", async () => {
  const users = a.collection("users");
  await expect(users.update(userId(a), { aiDailyLimit: 9999 })).rejects.toMatchObject({ status: 404 });
  expect(await users.update(userId(a), { name: "Manel" })).toMatchObject({
    name: "Manel",
    aiDailyLimit: 20,
  });
});

it("clears avatar when its photo is deleted", async () => {
  const photo = await createPhoto(a, plantA);
  expect((await a.collection("plants").update(plantA, { avatar: photo })).avatar).toBe(photo);
  await a.collection("plant_photos").delete(photo);
  expect((await a.collection("plants").getOne(plantA)).avatar).toBe("");
});

it("deletes plants and photos with their garden", async () => {
  const photo = await createPhoto(a, plantA);
  await a.collection("plants").update(plantA, { avatar: photo });
  await a.collection("gardens").delete(gardenA);
  await expect(server.admin.collection("plants").getOne(plantA)).rejects.toMatchObject({ status: 404 });
  await expect(server.admin.collection("plant_photos").getOne(photo)).rejects.toMatchObject({ status: 404 });
});

it("does not serve a photo file without a token", async () => {
  const photo = await a.collection("plant_photos").getOne(await createPhoto(a, plantA));
  const url = a.files.getURL(photo, photo.image);
  expect((await fetch(url)).status).toBe(404);
  const token = await a.files.getToken();
  expect((await fetch(a.files.getURL(photo, photo.image, { token }))).status).toBe(200);
});

it("lets users read species but not write them, and hides ai_usage", async () => {
  const species = await server.admin
    .collection("species")
    .create({ key: `citrus limon ${users}`, scientificName: "Citrus limon", profile: { family: "Rutaceae" } });
  expect((await a.collection("species").getOne(species.id)).scientificName).toBe("Citrus limon");
  await expect(
    a.collection("species").create({ key: "x y", scientificName: "X y", profile: {} }),
  ).rejects.toMatchObject({ status: 403 });
  await expect(a.collection("species").update(species.id, { scientificName: "Z" })).rejects.toMatchObject({
    status: 403,
  });
  await expect(a.collection("ai_usage").getList()).rejects.toMatchObject({ status: 403 });
});
