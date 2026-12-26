import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { Platform, StyleSheet, Text, View } from "react-native";

import { Icon } from "@/components/Icon";
import { Touch } from "@/components/Touch";
import { LANGUAGES, locale, t } from "@/i18n";
import { useColors, weight } from "@/theme";

const current = LANGUAGES.find(({ value }) => value === locale)!.label;

/** The current language with a globe. Without `onPress`, the menu around it opens. */
export function LanguagePill({ onPress }: { onPress?: () => void }) {
  const colors = useColors();
  const content = (
    <>
      <Icon color={colors.text} name="globe" size={21} />
      <Text style={[styles.text, { color: colors.text }]}>{current}</Text>
    </>
  );
  const label = {
    accessible: true,
    accessibilityRole: "button",
    accessibilityLabel: `${t("language")}: ${current}`,
  } as const;

  if (isLiquidGlassAvailable()) {
    return (
      <GlassView isInteractive style={styles.pill} {...label}>
        {content}
      </GlassView>
    );
  }
  if (onPress) {
    return (
      <Touch onPress={onPress} style={styles.pill} {...label}>
        {content}
      </Touch>
    );
  }
  return (
    <View style={[styles.pill, { backgroundColor: colors.card }]} {...label}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: Platform.OS === "ios" ? 44 : 48,
    borderRadius: 24,
    paddingLeft: 12,
    paddingRight: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    overflow: "hidden",
  },
  text: { fontSize: Platform.OS === "ios" ? 16 : 14, fontWeight: weight.strong },
});
