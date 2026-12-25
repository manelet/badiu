import * as Location from "expo-location";
import { getCalendars } from "expo-localization";

import { t } from "@/i18n";
import { OfflineError } from "@/lib/errors";

export type Place = { name: string; region: string; latitude: number; longitude: number; timezone: string };

type SearchResult = {
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
  admin1?: string;
  country?: string;
};

/** Two decimals are about 1 km: sufficient for the weather, and they do not show the exact home. */
function round(degrees: number) {
  return Math.round(degrees * 100) / 100;
}

export async function searchPlaces(text: string, locale: string): Promise<Place[]> {
  const name = text.trim();
  if (name.length < 2) return [];

  const query = new URLSearchParams({ name, count: "5", language: locale });
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${query}`).catch(() => {
    throw new OfflineError();
  });
  if (!response.ok) throw new Error(`The place search answered ${response.status}`);

  // The service leaves out `results` when it finds nothing.
  const { results = [] }: { results?: SearchResult[] } = await response.json();
  return results.map((result) => ({
    name: result.name,
    region: result.admin1 ?? result.country ?? "",
    latitude: round(result.latitude),
    longitude: round(result.longitude),
    timezone: result.timezone,
  }));
}

export async function currentPlace(): Promise<Place | "denied"> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return "denied";

  const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  const [address] = await Location.reverseGeocodeAsync(coords).catch(() => []);
  return {
    name: address?.city ?? address?.subregion ?? t("myLocation"),
    region: address?.region ?? "",
    latitude: round(coords.latitude),
    longitude: round(coords.longitude),
    timezone: getCalendars()[0].timeZone ?? "Europe/Madrid",
  };
}
