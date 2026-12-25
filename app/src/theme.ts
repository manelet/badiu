import { useColorScheme } from "react-native";

const light = {
  background: "#F6F7F4",
  card: "#FFFFFF",
  text: "#1B211C",
  muted: "#5C665E",
  border: "#D3D9D3",
  accent: "#2F7D4F",
  onAccent: "#FFFFFF",
  danger: "#B3261E",
};

const dark: typeof light = {
  background: "#101411",
  card: "#1B211C",
  text: "#ECF1EC",
  muted: "#9DA89F",
  border: "#39443C",
  accent: "#6FCB92",
  onAccent: "#0B2A17",
  danger: "#F2B8B5",
};

export function useColors() {
  return useColorScheme() === "dark" ? dark : light;
}
