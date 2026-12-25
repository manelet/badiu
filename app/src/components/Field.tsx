import { StyleSheet, Text, TextInput, type TextInputProps, View } from "react-native";

import { useColors } from "@/theme";

type Props = TextInputProps & { label: string; help?: string };

export function Field({ label, help, style, ...input }: Props) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        testID={label}
        placeholderTextColor={colors.muted}
        style={[
          styles.input,
          { color: colors.text, backgroundColor: colors.card, borderColor: colors.border },
          input.multiline && styles.multiline,
          style,
        ]}
        {...input}
      />
      {help ? <Text style={[styles.help, { color: colors.muted }]}>{help}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 15, fontWeight: "500" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 17 },
  multiline: { minHeight: 96, textAlignVertical: "top" },
  help: { fontSize: 14 },
});
