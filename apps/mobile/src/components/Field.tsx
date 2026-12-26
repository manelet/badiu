import { Children, type ComponentRef, type PropsWithChildren, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, type TextInputProps, View } from "react-native";

import { useColors } from "@/theme";

const ios = Platform.OS === "ios";

type Props = TextInputProps & { label: string; help?: string };

/** Fields that go together: one card with lines on iOS, and separate boxes on Android. */
export function FieldGroup({ children }: PropsWithChildren) {
  const colors = useColors();
  if (!ios) return <View style={styles.boxes}>{children}</View>;
  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      {Children.toArray(children).map((child, index) => (
        <View
          key={index}
          style={index > 0 && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

/** A text field with its label above the text. Put it in a `FieldGroup`. */
export function Field({ label, help, style, onFocus, onBlur, ...input }: Props) {
  const colors = useColors();
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const border = { borderColor: focused ? colors.accent : colors.muted, borderWidth: focused ? 2 : 1 };
  return (
    <View style={styles.field}>
      <Pressable
        accessible={false}
        onPress={() => field.current?.focus()}
        style={[styles.inside, !ios && styles.box, !ios && border, !ios && focused && styles.boxFocused]}
      >
        <Text style={[styles.label, { color: focused && !ios ? colors.accent : colors.muted }]}>{label}</Text>
        <TextInput
          accessibilityHint={help}
          accessibilityLabel={label}
          cursorColor={colors.accent}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          placeholderTextColor={colors.muted}
          ref={field}
          selectionColor={colors.accent}
          selectionHandleColor={colors.accent}
          style={[styles.input, { color: colors.text }, input.multiline && styles.multiline, style]}
          testID={label}
          {...input}
        />
      </Pressable>
      {help ? <Text style={[styles.help, { color: colors.muted }]}>{help}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  boxes: { gap: 12 },
  card: { borderRadius: 22, overflow: "hidden" },
  field: { gap: ios ? 0 : 5 },
  inside: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 10 },
  box: { borderRadius: 6, paddingHorizontal: 16, paddingVertical: 9 },
  // The thicker border must not move the text.
  boxFocused: { paddingHorizontal: 15, paddingVertical: 8 },
  label: { fontSize: 13, lineHeight: 18 },
  input: { fontSize: 17, padding: 0, minHeight: 26 },
  multiline: { minHeight: 80, textAlignVertical: "top" },
  help: { fontSize: 14, lineHeight: 19, paddingHorizontal: ios ? 18 : 16, paddingBottom: ios ? 12 : 0 },
});
