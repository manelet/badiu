import { type StyleProp, StyleSheet, Text, type TextStyle } from "react-native";

import { errorText } from "@/lib/errors";
import { useColors } from "@/theme";

type Props = { error?: unknown; text?: string; style?: StyleProp<TextStyle> };

/** One line of feedback. `error` accepts a caught error or a ready text. */
export function Message({ error, text, style }: Props) {
  const colors = useColors();
  if (!error && !text) return null;
  const content = error ? (typeof error === "string" ? error : errorText(error)) : text;
  return (
    <Text
      accessibilityLiveRegion="polite"
      style={[styles.text, { color: error ? colors.danger : colors.muted }, style]}
    >
      {content}
    </Text>
  );
}

const styles = StyleSheet.create({ text: { fontSize: 16, lineHeight: 22 } });
