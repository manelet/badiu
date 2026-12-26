import type { PropsWithChildren } from "react";
import { Platform, type StyleProp, StyleSheet, Text, View, type ViewStyle } from "react-native";

import { useColors, useDark, weight } from "@/theme";

/** A surface on the page. Only light iOS screens need a shadow to separate it. */
export function Card({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const colors = useColors();
  const isDark = useDark();
  return (
    <View
      style={[styles.card, { backgroundColor: colors.card }, Platform.OS === "ios" && !isDark && styles.shadow, style]}
    >
      {children}
    </View>
  );
}

export function CardTitle({ children }: PropsWithChildren) {
  return (
    <Text accessibilityRole="header" style={[styles.title, { color: useColors().text }]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 18 },
  shadow: { boxShadow: "0 1px 2px rgba(20,40,25,0.05), 0 10px 28px -14px rgba(20,40,25,0.2)" },
  title: { fontSize: 17, lineHeight: 22, fontWeight: weight.strong },
});
