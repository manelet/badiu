import { StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { signOut } from "@/features/auth/api";
import { t } from "@/i18n";
import { useColors } from "@/theme";

export default function Gardens() {
  const colors = useColors();
  return (
    <SafeAreaView style={styles.page}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {t("myGardens")}
      </Text>
      <Button kind="plain" title={t("signOut")} onPress={signOut} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, gap: 20 },
  title: { fontSize: 34, fontWeight: "700" },
});
