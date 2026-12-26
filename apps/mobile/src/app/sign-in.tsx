import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { Light } from "@/components/Light";
import { StartPlant } from "@/components/StartPlant";
import { LanguageMenu } from "@/features/auth/LanguageMenu";
import { ProviderButtons } from "@/features/auth/ProviderButtons";
import { t } from "@/i18n";
import { useColors, weight } from "@/theme";

export default function SignIn() {
  const colors = useColors();
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  return (
    <ScrollView
      alwaysBounceVertical={false}
      contentContainerStyle={[styles.page, { paddingTop: top + 6, paddingBottom: bottom + 8 }]}
      contentInsetAdjustmentBehavior="never"
      style={{ backgroundColor: colors.background }}
    >
      <Light strength="strong" />
      <View style={styles.bar}>
        <LanguageMenu />
      </View>
      <View style={styles.brand}>
        <StartPlant size={Math.min(236, height * 0.28)} />
        <Animated.View entering={FadeIn.duration(500).delay(300)} style={styles.texts}>
          <Text accessibilityRole="header" style={[styles.name, { color: colors.text }]}>
            {t("appName")}
          </Text>
          <Text style={[styles.tagline, { color: colors.muted }]}>{t("tagline")}</Text>
        </Animated.View>
      </View>
      <View style={styles.actions}>
        <ProviderButtons onNeedsInvite={() => router.push({ pathname: "/sign-up", params: { needsInvite: "1" } })} />
        <Button icon="mail" kind="soft" onPress={() => router.push("/email")} title={t("withEmail")} />
        <Button kind="plain" onPress={() => router.push("/sign-up")} title={t("signUp")} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1 },
  bar: { flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: 16 },
  brand: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, paddingVertical: 8 },
  texts: { alignItems: "center", gap: 4, marginTop: 6 },
  name: { fontSize: 50, lineHeight: 56, fontWeight: weight.title === "700" ? "700" : "500", letterSpacing: -1.7 },
  tagline: { fontSize: 17, lineHeight: 23, textAlign: "center" },
  actions: { gap: 10, paddingHorizontal: 24 },
});
