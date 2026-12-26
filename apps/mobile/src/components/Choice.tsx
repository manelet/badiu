import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { StyleSheet, View } from "react-native";

import { touchSelection } from "@/lib/haptics";

import { CardTitle } from "./Card";

export type ChoiceProps<Value extends string> = {
  label: string;
  options: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

/** One of two or three options, with the control of the system. */
export function Choice<Value extends string>({ label, options, value, onChange }: ChoiceProps<Value>) {
  return (
    <View style={styles.group}>
      <CardTitle>{label}</CardTitle>
      <SegmentedControl
        accessibilityLabel={label}
        onChange={({ nativeEvent }) => {
          touchSelection();
          onChange(options[nativeEvent.selectedSegmentIndex].value);
        }}
        selectedIndex={options.findIndex((option) => option.value === value)}
        testID={label}
        values={options.map((option) => option.label)}
      />
    </View>
  );
}

const styles = StyleSheet.create({ group: { gap: 9 } });
