import { StyleSheet, Switch } from "react-native";

import { useColors } from "@/theme";

export type SystemSwitchProps = { label: string; value: boolean; onChange: (value: boolean) => void };

export function SystemSwitch({ label, value, onChange }: SystemSwitchProps) {
  const { accent } = useColors();
  return (
    <Switch
      accessibilityLabel={label}
      onValueChange={onChange}
      style={styles.switch}
      trackColor={{ true: accent }}
      value={value}
    />
  );
}

// React Native puts the switch at the top of its line.
const styles = StyleSheet.create({ switch: { alignSelf: "center" } });
