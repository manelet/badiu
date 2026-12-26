import { act, fireEvent, screen, waitFor } from "expo-router/testing-library";
import { Alert } from "react-native";

import { press, startSignedIn, type } from "@/test/app";
import { garden, plant, species } from "@/test/data";
import { PLANT, PLANTS, plantServer } from "@/test/plantServer";
import { sent } from "@/test/server";

const SPECIES = "/api/badiu/species";

const newPlant = `/plants/new?gardenId=${garden.id}`;

it("saves with only a nickname", async () => {
  const { requests } = await startSignedIn(plantServer(), newPlant);
  expect(await screen.findByRole("button", { name: "Desa" })).toBeDisabled();
  await type("Nom de la planta", " Alfàbrega ");
  await press("Desa");
  await waitFor(() => expect(screen).toHavePathname(`/plants/${plant.id}`));
  expect(sent(requests, "POST", PLANTS)[0].body).toEqual({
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
  expect(sent(requests, "POST", SPECIES)).toHaveLength(0);
});

it("asks for litres only when the plant is in a pot", async () => {
  const { requests } = await startSignedIn(plantServer(), newPlant);
  await type("Nom de la planta", "Olivera");
  await type("Litres del test", "40");
  await press("A terra");
  expect(screen.queryByLabelText("Litres del test")).toBeNull();
  await press("Desa");
  await waitFor(() =>
    expect(sent(requests, "POST", PLANTS)[0]?.body).toMatchObject({ placement: "ground", potLitres: 0 }),
  );
});

it("saves that the rain does not reach the plant", async () => {
  const { requests } = await startSignedIn(plantServer(), newPlant);
  await type("Nom de la planta", "Alfàbrega");
  await fireEvent(screen.getByRole("switch", { name: "Li toca la pluja" }), "valueChange", false);
  await press("Desa");
  await waitFor(() => expect(sent(requests, "POST", PLANTS)[0]?.body.rainExposed).toBe(false));
});

it("accepts '7,5' as 7.5 litres", async () => {
  const { requests } = await startSignedIn(plantServer(), newPlant);
  await type("Nom de la planta", "Alfàbrega");
  await type("Litres del test", "7,5");
  await press("Desa");
  await waitFor(() => expect(sent(requests, "POST", PLANTS)[0]?.body.potLitres).toBe(7.5));
});

it.each(["molts", "-3", "1,2,3"])("does not save %j as litres", async (text) => {
  const { requests } = await startSignedIn(plantServer(), newPlant);
  await type("Nom de la planta", "Alfàbrega");
  await type("Litres del test", text);
  await press("Desa");
  expect(await screen.findByText("Escriu els litres amb un número, per exemple 7,5.")).toBeOnTheScreen();
  expect(sent(requests, "POST", PLANTS)).toHaveLength(0);
});

it("fetches the species sheet when a scientific name is given", async () => {
  const { requests } = await startSignedIn(plantServer(), newPlant);
  await type("Nom de la planta", "Llimoner");
  await type("Nom científic", "Citrus limon");
  await press("Desa");
  expect(await screen.findByText("Arbre fruiter.")).toBeOnTheScreen();
  expect(sent(requests, "POST", SPECIES)[0].body).toEqual({ scientificName: "Citrus limon" });
  expect(sent(requests, "PATCH", PLANT)[0].body).toEqual({ species: species.id });
});

it("saves the plant even when the species sheet fails", async () => {
  const unavailable = () => ({ status: 502, body: { status: 502, data: { ai: { code: "ai_unavailable" } } } });
  const server = plantServer();
  const { routes } = await startSignedIn({ ...server, [`POST ${SPECIES}`]: unavailable }, newPlant);
  await type("Nom de la planta", "Llimoner");
  await type("Nom científic", "Citrus limon");
  await press("Desa");
  expect(
    await screen.findByText("La IA no respon ara mateix. Torna-ho a provar d'aquí a una estona."),
  ).toBeOnTheScreen();
  expect(screen).toHavePathname(`/plants/${plant.id}`);

  Object.assign(routes, server);
  await press("Completa la fitxa");
  expect(await screen.findByText("Arbre fruiter.")).toBeOnTheScreen();
});

it("asks for the scientific name when a plant has no sheet and no name", async () => {
  await startSignedIn(plantServer(), `/plants/${plant.id}`);
  expect(await screen.findByText(/Afegeix el nom científic/)).toBeOnTheScreen();
  expect(screen.queryByRole("button", { name: "Completa la fitxa" })).toBeNull();
});

describe("edit", () => {
  const known = { scientificName: "Citrus limon", species: species.id };

  it("does not ask for the sheet again when the scientific name is the same", async () => {
    const { requests } = await startSignedIn(plantServer(known), `/plants/${plant.id}/edit`);
    await type("Notes", "Regar-lo poc");
    await press("Desa");
    await waitFor(() =>
      expect(sent(requests, "PATCH", PLANT)[0]?.body).toMatchObject({ notes: "Regar-lo poc", potLitres: 40 }),
    );
    expect(sent(requests, "PATCH", PLANT)[0].body).not.toHaveProperty("species");
    expect(sent(requests, "POST", SPECIES)).toHaveLength(0);
  });

  it("removes the old sheet when the scientific name changes", async () => {
    const olive = { ...species, id: "species00000002", scientificName: "Olea europaea" };
    const { requests } = await startSignedIn(
      { ...plantServer(known), [`POST ${SPECIES}`]: () => ({ body: olive }) },
      `/plants/${plant.id}/edit`,
    );
    await type("Nom científic", "Olea europaea");
    await press("Desa");
    await waitFor(() => expect(sent(requests, "PATCH", PLANT)).toHaveLength(2));
    expect(sent(requests, "PATCH", PLANT).map((request) => request.body.species)).toEqual(["", olive.id]);
  });

  it("deletes a plant after a confirmation", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const { requests } = await startSignedIn(
      { ...plantServer(), [`DELETE ${PLANT}`]: () => ({ status: 204 }) },
      `/plants/${plant.id}/edit`,
    );
    await press("Esborra la planta");
    const [title, message, buttons] = alert.mock.calls.at(-1)!;
    expect(title).toContain(plant.nickname);
    expect(message).toBe("També s'esborraran les seves fotos. No es pot desfer.");
    expect(sent(requests, "DELETE", PLANT)).toHaveLength(0);
    await act(async () => buttons!.find((button) => button.style === "destructive")!.onPress!());
    await waitFor(() => expect(screen).toHavePathname("/"));
    expect(sent(requests, "DELETE", PLANT)).toHaveLength(1);
  });
});

it("lists the plants of a garden and opens one", async () => {
  await startSignedIn(plantServer());
  await press(plant.nickname);
  await waitFor(() => expect(screen).toHavePathname(`/plants/${plant.id}`));
});
