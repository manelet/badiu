import { DarkTheme, DefaultTheme } from "expo-router";
import { createContext, type PropsWithChildren, use } from "react";
import { Platform, useColorScheme, useWindowDimensions } from "react-native";

const ios = Platform.OS === "ios";

// The neutral colors come from each system. The green, the light, and the plant colors are those of badiu.
const light = {
  background: ios ? "#F2F2F7" : "#F6FBF3",
  card: ios ? "#FFFFFF" : "#EAF0E7",
  /** An empty track or a photo that is not there yet. */
  fill: ios ? "#E7E9E6" : "#DEE5DB",
  text: ios ? "#111512" : "#181D18",
  muted: ios ? "#566159" : "#414942",
  border: ios ? "#DCDFDB" : "#C1C9BF",
  accent: ios ? "#2A7547" : "#28704A",
  onAccent: "#FFFFFF",
  tint: ios ? "#DDEEDF" : "#C9EBD0",
  onTint: ios ? "#1B5231" : "#0A3A20",
  danger: "#B3261E",
  sun: ios ? "rgba(255,203,112,0.62)" : "rgba(255,203,112,0.58)",
  leaf: ios ? "rgba(134,214,150,0.55)" : "rgba(134,214,150,0.5)",
  flowering: ios ? "#C52E50" : "#B3264A",
  harvest: ios ? "#A86A00" : "#8F5A00",
  sowing: ios ? "#2A7547" : "#28704A",
  ripple: "rgba(0,0,0,0.12)",
};

export type Colors = typeof light;

const dark: Colors = {
  background: ios ? "#000000" : "#101510",
  card: ios ? "#1C1C1E" : "#1C211C",
  fill: ios ? "#2C2D2E" : "#2B312B",
  text: ios ? "#F4F7F4" : "#DFE4DC",
  muted: ios ? "#A5AFA7" : "#C0C9BF",
  border: ios ? "#38393B" : "#414942",
  accent: ios ? "#6FCB92" : "#8BD7A1",
  onAccent: ios ? "#08240F" : "#00391C",
  tint: ios ? "#1D3A29" : "#234F35",
  onTint: ios ? "#A9E6BF" : "#BDEFC9",
  danger: ios ? "#FF8A80" : "#F2B8B5",
  sun: ios ? "rgba(214,138,52,0.42)" : "rgba(214,138,52,0.36)",
  leaf: ios ? "rgba(46,150,88,0.46)" : "rgba(46,150,88,0.42)",
  flowering: ios ? "#FF8597" : "#FFB1BD",
  harvest: "#FFC95C",
  sowing: ios ? "#6FCB92" : "#8BD7A1",
  ripple: "rgba(255,255,255,0.16)",
};

/** A sheet is one level above the page, so its colors change places. */
const onSheet: Record<"light" | "dark", Partial<Colors>> = {
  light: ios ? {} : { background: light.card, card: light.background },
  dark: ios ? { background: "#1C1C1E", card: "#2C2C2E" } : { background: dark.card, card: dark.background },
};

const SheetContext = createContext(false);

export function SheetColors({ children }: PropsWithChildren) {
  return <SheetContext value>{children}</SheetContext>;
}

export function useDark() {
  return useColorScheme() === "dark";
}

/** The colors of the surface below the component, or those of a given surface. */
export function useColors(surface?: "page" | "sheet"): Colors {
  const isDark = useDark();
  const inSheet = use(SheetContext);
  const colors = isDark ? dark : light;
  return (surface ? surface === "sheet" : inSheet) ? { ...colors, ...onSheet[isDark ? "dark" : "light"] } : colors;
}

/** The colors for the bars and the space between screens, which the system draws. */
export function useNavigationTheme() {
  const isDark = useDark();
  const { accent, background, border, danger, text } = useColors("page");
  const base = isDark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: { ...base.colors, primary: accent, background, card: background, border, notification: danger, text },
  };
}

/** The weight of the letters: iOS uses strong titles, and Android uses light ones. */
export const weight = {
  title: ios ? "700" : "400",
  strong: ios ? "600" : "500",
} as const;

/** With very large text, two columns become one. */
export function useLargeText() {
  return useWindowDimensions().fontScale >= 1.35;
}
