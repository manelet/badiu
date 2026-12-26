import * as SecureStore from "expo-secure-store";

import { ca } from "@/i18n/ca";
import { en } from "@/i18n/en";
import { es } from "@/i18n/es";
import { pickLocale } from "@/i18n";

describe.each([
  ["Spanish", es],
  ["English", en],
])("%s", (_language, texts) => {
  it("has the same keys as Catalan", () => {
    expect(Object.keys(texts).sort()).toEqual(Object.keys(ca).sort());
  });

  it("has the same parameters as Catalan", () => {
    const params = (text: string) => (text.match(/%\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(ca) as (keyof typeof ca)[]) {
      expect([key, params(texts[key])]).toEqual([key, params(ca[key])]);
    }
  });

  it("has 12 months", () => {
    expect(texts.months.split(",")).toHaveLength(12);
  });
});

it("follows the first phone language that the app has, with English as the default", () => {
  expect(pickLocale(["es", "ca"])).toBe("es");
  expect(pickLocale(["en", "es"])).toBe("en");
  expect(pickLocale(["fr", "ca"])).toBe("ca");
  expect(pickLocale(["fr", "de"])).toBe("en");
  expect(pickLocale([null])).toBe("en");
});

it("uses the language that the user chose before the language of the phone", async () => {
  const localeAtStart = () => {
    let locale = "";
    jest.isolateModules(() => (locale = require("@/i18n").locale));
    return locale;
  };
  expect(localeAtStart()).toBe("ca");
  await SecureStore.setItemAsync("language", "en");
  expect(localeAtStart()).toBe("en");
});
