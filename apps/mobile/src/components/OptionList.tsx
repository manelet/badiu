import { StyleSheet, Text, View } from "react-native";

import { useColors, weight } from "@/theme";

import { Icon } from "./Icon";
import { Touch } from "./Touch";

type Props<Value extends string> = {
  label: string;
  options: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

/** A list of options with a check next to the chosen one. */
export function OptionList<Value extends string>({ label, options, value, onChange }: Props<Value>) {
  const colors = useColors();
  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="radiogroup"
      style={[styles.list, { backgroundColor: colors.card }]}
    >
      {options.map((option, index) => {
        const chosen = option.value === value;
        return (
          <Touch
            accessibilityLabel={option.label}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[
              styles.option,
              index > 0 && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
            ]}
          >
            <Text style={[styles.text, { color: chosen ? colors.accent : colors.text }, chosen && styles.chosen]}>
              {option.label}
            </Text>
            {chosen ? <Icon color={colors.accent} name="check" size={22} /> : null}
          </Touch>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { borderRadius: 22, overflow: "hidden" },
  option: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 8,
    overflow: "hidden",
  },
  text: { fontSize: 17, flexShrink: 1 },
  chosen: { fontWeight: weight.strong },
});
