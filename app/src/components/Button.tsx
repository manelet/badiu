import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { useColors } from "@/theme";

type Props = {
  title: string;
  onPress: () => void;
  kind?: "main" | "plain" | "danger";
  busy?: boolean;
  disabled?: boolean;
};

export function Button({ title, onPress, kind = "main", busy = false, disabled = false }: Props) {
  const colors = useColors();
  const color = kind === "main" ? colors.onAccent : kind === "danger" ? colors.danger : colors.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      testID={title}
      accessibilityState={{ busy, disabled: busy || disabled }}
      disabled={busy || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === "main" && { backgroundColor: colors.accent },
        { opacity: pressed || disabled ? 0.6 : 1 },
      ]}
    >
      {busy ? <ActivityIndicator color={color} /> : <Text style={[styles.title, { color }]}>{title}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, borderRadius: 12, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 17, fontWeight: "600", textAlign: "center" },
});
