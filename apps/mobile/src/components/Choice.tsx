import { Pressable, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/theme";

type Props<Value extends string> = {
  label: string;
  options: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

export function Choice<Value extends string>({ label, options, value, onChange }: Props<Value>) {
  const colors = useColors();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.group}>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
      <View style={styles.options}>
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessible
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked }}
              testID={option.label}
              onPress={() => onChange(option.value)}
              style={[
                styles.option,
                { borderColor: checked ? colors.accent : colors.border },
                { backgroundColor: checked ? colors.accent : colors.card },
              ]}
            >
              <Text style={[styles.text, { color: checked ? colors.onAccent : colors.text }]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  label: { fontSize: 15, fontWeight: "500" },
  options: { flexDirection: "row", gap: 8 },
  option: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  text: { fontSize: 16, fontWeight: "500", textAlign: "center" },
});
