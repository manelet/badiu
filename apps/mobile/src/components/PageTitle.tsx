import { type StyleProp, StyleSheet, Text, type TextStyle, View } from "react-native";

import { useColors, weight } from "@/theme";

type Props = { title: string; detail?: string; detailStyle?: StyleProp<TextStyle> };

/** The title of a page below a photo, where the bar has no title. */
export function PageTitle({ title, detail, detailStyle }: Props) {
  const colors = useColors();
  return (
    <View style={styles.box}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {title}
      </Text>
      {detail ? <Text style={[styles.detail, { color: colors.muted }, detailStyle]}>{detail}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 3 },
  title: { fontSize: 30, lineHeight: 36, fontWeight: weight.title },
  detail: { fontSize: 16, lineHeight: 22 },
});
