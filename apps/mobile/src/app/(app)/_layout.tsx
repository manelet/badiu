import { Stack } from "expo-router";

import { useSheetOptions } from "@/components/Sheet";
import { useColors } from "@/theme";

// A link that opens a plant directly also gets the start screen below it.
export const unstable_settings = { anchor: "index" };

export default function AppLayout() {
  const colors = useColors();
  const sheet = useSheetOptions();
  return (
    // A background color here turns off the glass of the iOS bars.
    <Stack
      screenOptions={{
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerBackButtonDisplayMode: "minimal",
      }}
    >
      {/* iOS makes the title large only when it knows it before the first frame. */}
      <Stack.Screen name="index" options={{ headerLargeTitle: true }} />
      <Stack.Screen name="gardens/[gardenId]/index" options={{ headerLargeTitle: true }} />
      <Stack.Screen name="settings" options={sheet} />
      <Stack.Screen name="plants/add" options={sheet} />
    </Stack>
  );
}
