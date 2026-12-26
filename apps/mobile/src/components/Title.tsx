import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/theme";

export function Title({ title, subtitle }: { title: string; subtitle?: string }) {
  const colors = useColors();
  return (
    <View style={styles.box}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {title}
      </Text>
      {subtitle ? <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 2 },
  title: { fontSize: 34, fontWeight: "700" },
  subtitle: { fontSize: 17 },
});
