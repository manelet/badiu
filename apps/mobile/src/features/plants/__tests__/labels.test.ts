import { formatNumber } from "@/features/plants/labels";

jest.mock("@/i18n", () => ({ ...jest.requireActual("@/i18n") }));
const phone = jest.requireMock("@/i18n");

it.each([
  ["ca", "7,5"],
  ["es", "7,5"],
  ["en", "7.5"],
])("writes decimals as in %s", (locale, text) => {
  phone.locale = locale;
  expect(formatNumber(7.5)).toBe(text);
});
