import { render, screen } from "@testing-library/react-native";

import { formatMonths, seasonMonths } from "@/features/plants/months";
import { SpeciesSheet } from "@/features/plants/SpeciesSheet";
import { profile, species } from "@/test/data";

// The language comes from the phone and does not change while the app runs, so the test replaces it.
jest.mock("@/i18n", () => ({ ...jest.requireActual("@/i18n") }));
const phone = jest.requireMock("@/i18n");
beforeEach(() => void (phone.locale = "ca"));

function sheet(changes: Partial<typeof profile> = {}, latitude = 41) {
  return render(<SpeciesSheet species={{ ...species, profile: { ...profile, ...changes } }} latitude={latitude} />);
}

it("shows care texts in the app language", async () => {
  await sheet();
  expect(screen.getByText("Protegeix-lo del fred.")).toBeOnTheScreen();
  phone.locale = "es";
  await sheet();
  expect(screen.getByText("Protégelo del frío.")).toBeOnTheScreen();
  phone.locale = "en";
  await sheet();
  expect(screen.getByText("Protect it from the cold.")).toBeOnTheScreen();
});

it("shows if the plant is toxic to pets", async () => {
  await sheet({ toxicToPets: true });
  expect(screen.getByText("Tòxica per a gats o gossos")).toBeOnTheScreen();
  await sheet({ toxicToPets: false });
  expect(screen.getByText("No consta que sigui tòxica")).toBeOnTheScreen();
});

it("shows 'unknown' for toxicToPets null, not 'safe'", async () => {
  await sheet({ toxicToPets: null });
  expect(screen.getByText("No ho sabem")).toBeOnTheScreen();
  expect(screen.queryByText("No consta que sigui tòxica")).toBeNull();
});

it("reads the year to a screen reader as text", async () => {
  await sheet();
  expect(screen.getByLabelText("Floració: abr. – maig")).toBeOnTheScreen();
  expect(screen.getByLabelText("Collita: nov. – gen.")).toBeOnTheScreen();
  expect(screen.getByLabelText("Sembra: març – abr.")).toBeOnTheScreen();
});

it("says that the sheet comes from AI", async () => {
  await sheet();
  expect(screen.getByText(/Fitxa feta amb IA/)).toBeOnTheScreen();
});

it("hides the harvest when there is none", async () => {
  await sheet({ harvestMonths: [] });
  expect(screen.queryByText("Collita")).toBeNull();
  expect(screen.getByText("Floració")).toBeOnTheScreen();
});

it("shifts harvest months by 6 in the southern hemisphere", async () => {
  expect(seasonMonths([11, 12, 1], -34)).toEqual([5, 6, 7]);
  expect(seasonMonths([11, 12, 1], 41)).toEqual([11, 12, 1]);
  await sheet({}, -34);
  expect(screen.getByText("maig – jul.")).toBeOnTheScreen();
});

it.each([
  [[11, 12, 1, 2, 3], "nov. – març"],
  [[1, 2, 3, 11, 12], "nov. – març"],
  [[6], "juny"],
  [[3, 4, 9, 10], "març – abr., set. – oct."],
  [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], "tot l'any"],
])("writes months %j as %s", (months, text) => {
  expect(formatMonths(months)).toBe(text);
});
