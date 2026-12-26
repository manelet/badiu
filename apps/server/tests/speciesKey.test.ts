import { expect, it } from "vitest";
// @ts-expect-error: PocketBase hook files are plain CommonJS without types.
import { speciesKey } from "../pb_hooks/lib/species.js";

it.each([
  ["Citrus limon", "citrus limon"],
  ["  Citrus × limon (L.) Osbeck ", "citrus limon"],
  ["Citrus x limon", "citrus limon"],
  ["Citrus Limon", "citrus limon"],
  ["Lavandula angustifolia 'Hidcote'", "lavandula angustifolia"],
  ["Aloë vera", "aloe vera"],
  ["Capsella bursa-pastoris", "capsella bursa-pastoris"],
  ["Monstera", "monstera"],
  ["Monstera Adans.", "monstera"],
  ["Rosa sp.", "rosa"],
  ["Rosa spp", "rosa"],
  ["Brassica oleracea var. italica Plenck", "brassica oleracea var. italica"],
  ["Beta vulgaris subsp. vulgaris", "beta vulgaris subsp. vulgaris"],
  ["Beta vulgaris ssp. vulgaris", "beta vulgaris subsp. vulgaris"],
  ["", ""],
  ["123", ""],
])("reads %j as %j", (name, key) => {
  expect(speciesKey(name)).toBe(key);
});

it("accepts a value that is not text", () => {
  expect(speciesKey(undefined)).toBe("");
  expect(speciesKey(42)).toBe("");
});
