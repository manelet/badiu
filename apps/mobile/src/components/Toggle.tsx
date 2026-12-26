import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/theme";

import { SystemSwitch, type SystemSwitchProps } from "./SystemSwitch";

/** Something that is or is not true, with the switch of the system. */
export function Toggle(props: SystemSwitchProps) {
  const colors = useColors();
  return (
    <View style={styles.line}>
      <Text style={[styles.text, { color: colors.text }]}>{props.label}</Text>
      <SystemSwitch {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 44 },
  text: { fontSize: 17, lineHeight: 22, flexShrink: 1 },
});
