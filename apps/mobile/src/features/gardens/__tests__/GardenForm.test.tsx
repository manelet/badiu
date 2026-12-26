import { act, screen, waitFor } from "expo-router/testing-library";
import * as Location from "expo-location";
import { Alert } from "react-native";

import { press, startSignedIn, type } from "@/test/app";
import { barTitle, nativeNames } from "@/test/native";
import { list, user } from "@/test/server";

const GARDENS = "GET /api/collections/gardens/records";
const PLANTS = "GET /api/collections/plants/records";
const garden = {
  id: "garden000000001",
  collectionName: "gardens",
  owner: user.id,
  name: "Terrat",
  latitude: 41.45,
  longitude: 2.25,
  placeName: "Badalona",
  timezone: "Europe/Madrid",
};
const ONE = `GET /api/collections/gardens/records/${garden.id}`;
const plants = () => ({ body: list([]) });

function gardens(...items: object[]) {
  return () => ({ body: list(items) });
}

describe("start screen", () => {
  it("offers one button to create the first garden", async () => {
    await startSignedIn({ [GARDENS]: gardens() });
    await press("Crea el teu primer jardí");
    expect(await screen.findByLabelText("Nom del jardí")).toBeOnTheScreen();
  });

  it("opens the only garden directly", async () => {
    await startSignedIn({ [GARDENS]: gardens(garden), [ONE]: () => ({ body: garden }), [PLANTS]: plants });
    await waitFor(() => expect(barTitle()).toBe("Terrat"));
    expect(screen).toHavePathname("/");
  });

  it("lets the owner of one garden edit it, add another one, and open the settings", async () => {
    await startSignedIn({ [GARDENS]: gardens(garden), [ONE]: () => ({ body: garden }), [PLANTS]: plants });
    await waitFor(() =>
      expect(nativeNames()).toEqual(expect.arrayContaining(["Edita el jardí", "Afegeix un jardí", "Configuració"])),
    );
    await press("Afegeix un jardí");
    expect(screen).toHavePathname("/gardens/new");
  });

  it("lists several gardens with their number of plants", async () => {
    const expand = { plants_via_garden: [{ id: "p1" }, { id: "p2" }] };
    await startSignedIn({ [GARDENS]: gardens({ ...garden, expand }, { ...garden, id: "g2", name: "Hort" }) });
    expect(await screen.findByText("Badalona · Plantes: 2")).toBeOnTheScreen();
    expect(screen.getByText("Badalona · Plantes: 0")).toBeOnTheScreen();
    await press("Hort, Badalona, Plantes: 0");
    expect(screen).toHavePathname("/gardens/g2");
  });

  it("shows the error and tries again", async () => {
    const { routes } = await startSignedIn({ [GARDENS]: () => ({ status: 400 }) });
    await screen.findByText("Alguna cosa ha fallat. Torna-ho a provar.");
    routes[GARDENS] = gardens();
    await press("Torna-ho a provar");
    expect(await screen.findByRole("button", { name: "Crea el teu primer jardí" })).toBeOnTheScreen();
  });
});

const badalona = {
  name: "Badalona",
  latitude: 41.45004,
  longitude: 2.24741,
  timezone: "Europe/Madrid",
  admin1: "Catalunya",
};

it("tells the current reason when the location first has no permission and then does not come", async () => {
  jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce({ granted: false } as never);
  await startSignedIn({ [GARDENS]: gardens() }, "/gardens/new");
  await press("Fes servir la meva ubicació");
  expect(await screen.findByText(/No tenim permís per veure la ubicació/)).toBeOnTheScreen();

  jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce({ granted: true } as never);
  jest.mocked(Location.getCurrentPositionAsync).mockRejectedValueOnce(new Error("Current location is unavailable"));
  await press("Fes servir la meva ubicació");
  expect(await screen.findByText(/No hem pogut trobar la ubicació/)).toBeOnTheScreen();
  expect(screen.queryByText(/No tenim permís/)).toBeNull();
});

it("creates a garden from a searched town after location permission is denied", async () => {
  jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue({ granted: false } as never);
  const { requests } = await startSignedIn(
    {
      [GARDENS]: gardens(),
      "GET /v1/search": () => ({ body: { results: [badalona] } }),
      "POST /api/collections/gardens/records": () => ({ body: garden }),
    },
    "/gardens/new",
  );
  await type("Nom del jardí", " Terrat ");
  await press("Fes servir la meva ubicació");
  expect(await screen.findByText(/No tenim permís per veure la ubicació/)).toBeOnTheScreen();
  await type("Poble o ciutat", "Badalona");
  await press("Cerca");
  await press("Badalona, Catalunya");
  await press("Desa");
  await waitFor(() =>
    expect(
      requests.find((request) => request.path.endsWith("gardens/records") && request.method === "POST")?.body,
    ).toEqual({
      owner: user.id,
      name: "Terrat",
      latitude: 41.45,
      longitude: 2.25,
      placeName: "Badalona",
      timezone: "Europe/Madrid",
    }),
  );
  await waitFor(() => expect(screen).toHavePathname("/"));
});

it("says when a search finds no town", async () => {
  await startSignedIn({ [GARDENS]: gardens(), "GET /v1/search": () => ({ body: {} }) }, "/gardens/new");
  await type("Poble o ciutat", "xyzxyz");
  await press("Cerca");
  expect(await screen.findByText("No hem trobat cap lloc amb aquest nom.")).toBeOnTheScreen();
});

it("needs a name and a place before saving", async () => {
  await startSignedIn(
    { [GARDENS]: gardens(), "GET /v1/search": () => ({ body: { results: [badalona] } }) },
    "/gardens/new",
  );
  const save = () => screen.getByRole("button", { name: "Desa" });
  await type("Nom del jardí", "Terrat");
  expect(save()).toBeDisabled();
  await type("Poble o ciutat", "Badalona");
  await press("Cerca");
  await press("Badalona, Catalunya");
  expect(save()).toBeEnabled();
  await type("Nom del jardí", "   ");
  expect(save()).toBeDisabled();
});

it("changes only the name and keeps the place", async () => {
  const PATCH = `PATCH /api/collections/gardens/records/${garden.id}`;
  const { requests } = await startSignedIn(
    {
      [GARDENS]: gardens(garden),
      [ONE]: () => ({ body: garden }),
      [PLANTS]: plants,
      [PATCH]: () => ({ body: garden }),
    },
    `/gardens/${garden.id}/edit`,
  );
  await type("Nom del jardí", "Pati");
  await press("Desa");
  await waitFor(() =>
    expect(requests.find((request) => request.method === "PATCH")?.body).toMatchObject({
      name: "Pati",
      latitude: 41.45,
      placeName: "Badalona",
    }),
  );
});

it("warns that deleting a garden also deletes its plants and photos", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  const DELETE = `DELETE /api/collections/gardens/records/${garden.id}`;
  const { requests, routes } = await startSignedIn(
    {
      [GARDENS]: gardens(garden),
      [ONE]: () => ({ body: garden }),
      [PLANTS]: plants,
      [DELETE]: () => ({ status: 204 }),
    },
    `/gardens/${garden.id}/edit`,
  );
  await press("Esborra el jardí");
  const [title, message, buttons] = alert.mock.calls[0];
  expect(title).toContain("Terrat");
  expect(message).toBe("També s'esborraran les seves plantes i fotos. No es pot desfer.");
  expect(requests.some((request) => request.method === "DELETE")).toBe(false);

  routes[GARDENS] = gardens();
  await act(async () => buttons!.find((button) => button.style === "destructive")!.onPress!());
  expect(await screen.findByRole("button", { name: "Crea el teu primer jardí" })).toBeOnTheScreen();
  expect(requests.some((request) => request.method === "DELETE")).toBe(true);
});
