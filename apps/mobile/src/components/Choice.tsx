import { Host, Picker, Text } from "@expo/ui/swift-ui";
import { accessibilityLabel, controlSize, pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";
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
      <Host matchContents={{ vertical: true }}>
        <Picker
          // The usual size is only 32 points high, which is small for a finger.
          modifiers={[pickerStyle("segmented"), controlSize("extraLarge"), accessibilityLabel(label)]}
          onSelectionChange={(next) => {
            touchSelection();
            onChange(next as Value);
          }}
          selection={value}
          testID={label}
        >
          {options.map((option) => (
            <Text key={option.value} modifiers={[tag(option.value)]}>
              {option.label}
            </Text>
          ))}
        </Picker>
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({ group: { gap: 9 } });
