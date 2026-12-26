import * as Location from "expo-location";

import { currentPlace, searchPlaces } from "@/features/gardens/places";
import { errorCode } from "@/lib/errors";
import { fakeServer } from "@/test/server";

const SEARCH = "GET /v1/search";
const badalona = {
  id: 3129028,
  name: "Badalona",
  latitude: 41.45004,
  longitude: 2.24741,
  timezone: "Europe/Madrid",
  country: "Espanya",
  admin1: "Catalunya",
};

it("maps a search result", async () => {
  const { requests } = fakeServer({ [SEARCH]: () => ({ body: { results: [badalona] } }) });
  expect(await searchPlaces(" Badalona ", "ca")).toEqual([
    { name: "Badalona", region: "Catalunya", latitude: 41.45, longitude: 2.25, timezone: "Europe/Madrid" },
  ]);
  expect(Object.fromEntries(requests[0].query)).toEqual({ name: "Badalona", count: "5", language: "ca" });
});

it("shows the country when a place has no region", async () => {
  fakeServer({ [SEARCH]: () => ({ body: { results: [{ ...badalona, admin1: undefined }] } }) });
  expect((await searchPlaces("Badalona", "ca"))[0].region).toBe("Espanya");
});

it("returns [] when the service has no results", async () => {
  fakeServer({ [SEARCH]: () => ({ body: { generationtime_ms: 0.2 } }) });
  expect(await searchPlaces("xyzxyz", "ca")).toEqual([]);
});

it("does not search with fewer than 2 characters", async () => {
  const { requests } = fakeServer();
  expect(await searchPlaces(" B ", "ca")).toEqual([]);
  expect(requests).toHaveLength(0);
});

it("reports that there is no connection", async () => {
  fakeServer({ [SEARCH]: () => "offline" });
  const error = await searchPlaces("Badalona", "ca").catch((error) => error);
  expect(errorCode(error)).toBe("offline");
});

it("rejects when the service fails", async () => {
  fakeServer({ [SEARCH]: () => ({ status: 500 }) });
  await expect(searchPlaces("Badalona", "ca")).rejects.toThrow("500");
});

it("returns 'denied' when permission is refused", async () => {
  jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue({ granted: false } as never);
  expect(await currentPlace()).toBe("denied");
});

it("reads the current place, rounded to about 1 km", async () => {
  jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue({ granted: true } as never);
  jest
    .mocked(Location.getCurrentPositionAsync)
    .mockResolvedValue({ coords: { latitude: 41.456789, longitude: 2.241234 } } as never);
  jest.mocked(Location.reverseGeocodeAsync).mockResolvedValue([{ city: "Badalona", region: "Catalunya" }] as never);
  expect(await currentPlace()).toEqual({
    name: "Badalona",
    region: "Catalunya",
    latitude: 41.46,
    longitude: 2.24,
    timezone: "Europe/Madrid",
  });
});

it("keeps the position when the phone cannot find its name", async () => {
  jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue({ granted: true } as never);
  jest
    .mocked(Location.getCurrentPositionAsync)
    .mockResolvedValue({ coords: { latitude: 41.45, longitude: 2.25 } } as never);
  jest.mocked(Location.reverseGeocodeAsync).mockRejectedValue(new Error("no geocoder"));
  expect(await currentPlace()).toMatchObject({ name: "La meva ubicació", latitude: 41.45 });
});
