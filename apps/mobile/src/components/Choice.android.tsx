import { SegmentedButton, SingleChoiceSegmentedButtonRow, Text } from "@expo/ui/jetpack-compose";
import { StyleSheet, View } from "react-native";

import { CardTitle } from "./Card";
import type { ChoiceProps } from "./Choice";
import { MaterialHost } from "./MaterialHost";

/** One of two or three options, with the control of the system. */
export function Choice<Value extends string>({ label, options, value, onChange }: ChoiceProps<Value>) {
  return (
    <View style={styles.group}>
      <CardTitle>{label}</CardTitle>
      <MaterialHost matchContents={{ vertical: true }}>
        <SingleChoiceSegmentedButtonRow>
          {options.map((option) => (
            <SegmentedButton
              key={option.value}
              onClick={() => onChange(option.value)}
              selected={option.value === value}
            >
              <SegmentedButton.Label>
                <Text>{option.label}</Text>
              </SegmentedButton.Label>
            </SegmentedButton>
          ))}
        </SingleChoiceSegmentedButtonRow>
      </MaterialHost>
    </View>
  );
}

const styles = StyleSheet.create({ group: { gap: 9 } });
