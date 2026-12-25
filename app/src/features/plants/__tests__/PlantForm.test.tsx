import { act, fireEvent, screen, waitFor } from "expo-router/testing-library";
import { Alert } from "react-native";

import { press, startSignedIn, type } from "@/test/app";
import { garden, plant, species } from "@/test/data";
import { type FakeRequest, list } from "@/test/server";

const PLANTS = "/api/collections/plants/records";
const ONE = `${PLANTS}/${plant.id}`;
const SPECIES = "POST /api/badiu/species";

const common = {
  "GET /api/collections/gardens/records": () => ({ body: list([garden]) }),
  [`GET /api/collections/gardens/records/${garden.id}`]: () => ({ body: garden }),
  "GET /api/collections/plant_photos/records": () => ({ body: list([]) }),
  [`GET ${PLANTS}`]: () => ({ body: list([plant]) }),
  [`GET ${ONE}`]: () => ({ body: plant }),
};

/** A server that keeps one plant, so the screens show what the form saved. */
function plantServer(start = plant) {
  let saved = start;
  const save = ({ body }: FakeRequest) => {
    saved = { ...saved, ...body };
    return { body: saved };
  };
  const one = () => ({ body: { ...saved, expand: saved.species ? { species } : {} } });
  return { ...common, [`POST ${PLANTS}`]: save, [`PATCH ${ONE}`]: save, [`GET ${ONE}`]: one };
}

const newPlant = `/plants/new?gardenId=${garden.id}`;

function sent(requests: FakeRequest[], method: string, path = PLANTS) {
  return requests.filter((request) => request.method === method && request.path.startsWith(path));
}

it("saves with only a nickname", async () => {
  const { requests } = await startSignedIn(plantServer(), newPlant);
  expect(await screen.findByRole("button", { name: "Desa" })).toBeDisabled();
  await type("Nom de la planta", " Alfàbrega ");
  await press("Desa");
  await waitFor(() => expect(screen).toHavePathname(`/plants/${plant.id}`));
  expect(sent(requests, "POST")[0].body).toEqual({
    garden: garden.id,
    nickname: "Alfàbrega",
    scientificName: "",
    placement: "pot",
    potLitres: 0,
    sun: "full",
    rainExposed: true,
    plantedAt: "",
    notes: "",
  });
  expect(sent(requests, "POST", "/api/badiu/")).toHaveLength(0);
});

it("asks for litres only when the plant is in a pot", async () => {
  const { requests } = await startSignedIn(plantServer(), newPlant);
  await type("Nom de la planta", "Olivera");
  await type("Litres del test", "40");
  await fireEvent.press(screen.getByRole("radio", { name: "A terra" }));
  expect(screen.queryByLabelText("Litres del test")).toBeNull();
  await press("Desa");
  await waitFor(() => expect(sent(requests, "POST")[0]?.body).toMatchObject({ placement: "ground", potLitres: 0 }));
});

it("accepts '7,5' as 7.5 litres", async () => {
  const { requests } = await startSignedIn(plantServer(), newPlant);
  await type("Nom de la planta", "Alfàbrega");
  await type("Litres del test", "7,5");
  await press("Desa");
  await waitFor(() => expect(sent(requests, "POST")[0]?.body.potLitres).toBe(7.5));
});

it.each(["molts", "-3", "1,2,3"])("does not save %j as litres", async (text) => {
  const { requests } = await startSignedIn(plantServer(), newPlant);
  await type("Nom de la planta", "Alfàbrega");
  await type("Litres del test", text);
  await press("Desa");
  expect(await screen.findByText("Escriu els litres amb un número, per exemple 7,5.")).toBeOnTheScreen();
  expect(sent(requests, "POST")).toHaveLength(0);
});

it("fetches the species sheet when a scientific name is given", async () => {
  const { requests } = await startSignedIn({ ...plantServer(), [SPECIES]: () => ({ body: species }) }, newPlant);
  await type("Nom de la planta", "Llimoner");
  await type("Nom científic", "Citrus limon");
  await press("Desa");
  expect(await screen.findByText("Arbre fruiter.")).toBeOnTheScreen();
  expect(sent(requests, "POST", "/api/badiu/")[0].body).toEqual({ scientificName: "Citrus limon" });
  expect(sent(requests, "PATCH")[0].body).toEqual({ species: species.id });
});

it("saves the plant even when the species sheet fails", async () => {
  const unavailable = () => ({ status: 502, body: { status: 502, data: { ai: { code: "ai_unavailable" } } } });
  const { routes } = await startSignedIn({ ...plantServer(), [SPECIES]: unavailable }, newPlant);
  await type("Nom de la planta", "Llimoner");
  await type("Nom científic", "Citrus limon");
  await press("Desa");
  expect(await screen.findByText("La IA no respon ara mateix. Torna-ho a provar d'aquí a una estona.")).toBeOnTheScreen();
  expect(screen).toHavePathname(`/plants/${plant.id}`);

  routes[SPECIES] = () => ({ body: species });
  await press("Completa la fitxa");
  expect(await screen.findByText("Arbre fruiter.")).toBeOnTheScreen();
});

it("asks for the scientific name when a plant has no sheet and no name", async () => {
  await startSignedIn(plantServer(), `/plants/${plant.id}`);
  expect(await screen.findByText(/Afegeix el nom científic/)).toBeOnTheScreen();
  expect(screen.queryByRole("button", { name: "Completa la fitxa" })).toBeNull();
});

describe("edit", () => {
  const known = { ...plant, scientificName: "Citrus limon", species: species.id };

  it("does not ask for the sheet again when the scientific name is the same", async () => {
    const { requests } = await startSignedIn(plantServer(known), `/plants/${plant.id}/edit`);
    await type("Notes", "Regar-lo poc");
    await press("Desa");
    await waitFor(() => expect(sent(requests, "PATCH")[0]?.body).toMatchObject({ notes: "Regar-lo poc", potLitres: 40 }));
    expect(sent(requests, "PATCH")[0].body).not.toHaveProperty("species");
    expect(sent(requests, "POST", "/api/badiu/")).toHaveLength(0);
  });

  it("removes the old sheet when the scientific name changes", async () => {
    const olive = { ...species, id: "species00000002", scientificName: "Olea europaea" };
    const { requests } = await startSignedIn(
      { ...plantServer(known), [SPECIES]: () => ({ body: olive }) },
      `/plants/${plant.id}/edit`,
    );
    await type("Nom científic", "Olea europaea");
    await press("Desa");
    await waitFor(() => expect(sent(requests, "PATCH")).toHaveLength(2));
    expect(sent(requests, "PATCH").map((request) => request.body.species)).toEqual(["", olive.id]);
  });

  it("deletes a plant after a confirmation", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const { requests } = await startSignedIn(
      { ...plantServer(), [`DELETE ${ONE}`]: () => ({ status: 204 }) },
      `/plants/${plant.id}/edit`,
    );
    await press("Esborra la planta");
    const [title, message, buttons] = alert.mock.calls.at(-1)!;
    expect(title).toContain(plant.nickname);
    expect(message).toBe("També s'esborraran les seves fotos. No es pot desfer.");
    expect(sent(requests, "DELETE")).toHaveLength(0);
    await act(async () => buttons!.find((button) => button.style === "destructive")!.onPress!());
    await waitFor(() => expect(screen).toHavePathname("/"));
    expect(sent(requests, "DELETE")).toHaveLength(1);
  });
});

it("lists the plants of a garden and opens one", async () => {
  await startSignedIn(plantServer());
  await press(plant.nickname);
  await waitFor(() => expect(screen).toHavePathname(`/plants/${plant.id}`));
});
