import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { useSheetOptions } from "@/components/Sheet";
import { StartCover } from "@/components/StartPlant";
import { SessionProvider, useSession } from "@/features/auth/session";
import { t } from "@/i18n";
import { queryClient } from "@/lib/queryClient";
import { useColors, useNavigationTheme } from "@/theme";

SplashScreen.preventAutoHideAsync();
// The first frame of the app shows the same pot. Only iOS can fade.
SplashScreen.setOptions({ fade: true, duration: 250 });

export default function RootLayout() {
  const theme = useNavigationTheme();
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <ThemeProvider value={theme}>
          <StatusBar style="auto" />
          <Navigation />
        </ThemeProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
}

function Navigation() {
  const { status } = useSession();
  const colors = useColors();
  const sheet = useSheetOptions();

  useEffect(() => {
    if (status !== "loading") SplashScreen.hide();
  }, [status]);

  if (status === "loading") return null;
  const screens = (
    <Stack screenOptions={{ headerShown: false, headerTintColor: colors.text, headerShadowVisible: false }}>
      <Stack.Screen name="oauth" options={{ animation: "none" }} />
      <Stack.Protected guard={status === "signedIn"} redirectTo="sign-in">
        <Stack.Screen name="(app)" options={{ animation: "fade" }} />
      </Stack.Protected>
      <Stack.Protected guard={status === "signedOut"} redirectTo="(app)">
        <Stack.Screen name="sign-in" options={{ animation: "fade" }} />
        <Stack.Screen name="email" options={sheet} />
        <Stack.Screen
          name="sign-up"
          options={{
            headerShown: true,
            title: t("signUp"),
            headerBackTitle: t("back"),
            headerBackButtonDisplayMode: "minimal",
          }}
        />
      </Stack.Protected>
    </Stack>
  );
  return <StartCover shows={status === "signedIn"}>{screens}</StartCover>;
}
