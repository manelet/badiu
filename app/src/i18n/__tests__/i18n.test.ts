import { ca } from "@/i18n/ca";
import { es } from "@/i18n/es";
import { pickLocale } from "@/i18n";

it("has the same keys in Catalan and Spanish", () => {
  expect(Object.keys(es).sort()).toEqual(Object.keys(ca).sort());
});

it("has the same parameters in Catalan and Spanish", () => {
  const params = (text: string) => (text.match(/%\{\w+\}/g) ?? []).sort();
  for (const key of Object.keys(ca) as (keyof typeof ca)[]) {
    expect([key, params(es[key])]).toEqual([key, params(ca[key])]);
  }
});

it("follows the first phone language that the app has, with Catalan as the default", () => {
  expect(pickLocale(["es", "ca"])).toBe("es");
  expect(pickLocale(["en", "es"])).toBe("es");
  expect(pickLocale(["en", "fr"])).toBe("ca");
  expect(pickLocale([null])).toBe("ca");
});
