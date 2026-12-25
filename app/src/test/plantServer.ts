import type { PlantPhoto } from "@/features/photos/avatar";
import type { Plant } from "@/features/plants/queries";

import { garden, photo, plant, species } from "./data";
import { type FakeRequest, list } from "./server";

export const GARDENS = "/api/collections/gardens/records";
export const PLANTS = "/api/collections/plants/records";
export const PHOTOS = "/api/collections/plant_photos/records";
export const PLANT = `${PLANTS}/${plant.id}`;

/** The photo that the server returns after an upload. */
export const addedPhoto = photo("photoadded00001", "2026-12-25 10:00:00.000Z");

/** A server with one garden and one plant. It keeps what the app saves, so the screens show it. */
export function plantServer(start: Partial<Plant> = {}, startPhotos: PlantPhoto[] = []) {
  let saved = { ...plant, ...start };
  let photos = startPhotos;

  const current = () => ({
    ...saved,
    expand: { plant_photos_via_plant: photos, ...(saved.species ? { species } : {}) },
  });
  const save = ({ body }: FakeRequest) => {
    saved = { ...saved, ...body };
    return { body: current() };
  };
  const removePhoto = (id: string) => () => {
    photos = photos.filter((item) => item.id !== id);
    if (saved.avatar === id) saved = { ...saved, avatar: "" };
    return { status: 204 };
  };

  return {
    [`GET ${GARDENS}`]: () => ({ body: list([garden]) }),
    [`GET ${GARDENS}/${garden.id}`]: () => ({ body: garden }),
    [`GET ${PLANTS}`]: () => ({ body: list([current()]) }),
    [`GET ${PLANT}`]: () => ({ body: current() }),
    [`POST ${PLANTS}`]: save,
    [`PATCH ${PLANT}`]: save,
    [`POST ${PHOTOS}`]: () => {
      photos = [...photos, addedPhoto];
      return { body: addedPhoto };
    },
    ...Object.fromEntries(startPhotos.map(({ id }) => [`DELETE ${PHOTOS}/${id}`, removePhoto(id)])),
    "POST /api/files/token": () => ({ body: { token: "file-token" } }),
    "POST /api/badiu/species": () => ({ body: species }),
  };
}

export function sent(requests: FakeRequest[], method: string, path: string) {
  return requests.filter((request) => request.method === method && request.path === path);
}
