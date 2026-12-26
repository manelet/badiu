import type { ReactNode } from "react";
import { ActivityIndicator, Platform, StyleSheet, Text } from "react-native";

import { type Colors, useColors, weight } from "@/theme";

import { Icon, type IconName } from "./Icon";
import { Touch } from "./Touch";

type Look = { background: string; text: string; border?: string };

type Props = {
  title: string;
  onPress: () => void;
  kind?: "main" | "soft" | "plain" | "danger";
  icon?: IconName;
  /** A picture in place of an icon, for example the logo of a provider. */
  image?: ReactNode;
  /** Colors that another company requires. */
  look?: Look;
  busy?: boolean;
  disabled?: boolean;
};

function lookOf(kind: NonNullable<Props["kind"]>, colors: Colors): Look {
  switch (kind) {
    case "main":
      return { background: colors.accent, text: colors.onAccent };
    case "soft":
      return { background: colors.tint, text: colors.onTint };
    case "danger":
      return { background: colors.card, text: colors.danger };
    case "plain":
      return { background: "transparent", text: colors.accent };
  }
}

export function Button({ title, onPress, kind = "main", icon, image, look, busy = false, disabled = false }: Props) {
  const colors = useColors();
  const { background, text, border } = look ?? lookOf(kind, colors);
  return (
    <Touch
      accessibilityLabel={title}
      accessibilityState={{ busy, disabled: busy || disabled }}
      disabled={busy || disabled}
      onPress={onPress}
      style={[
        styles.button,
        { backgroundColor: background },
        border ? { borderColor: border, borderWidth: 1 } : null,
        kind === "plain" && styles.plain,
        disabled && styles.disabled,
      ]}
      testID={title}
    >
      {busy ? (
        <ActivityIndicator color={text} />
      ) : (
        <>
          {image ?? (icon ? <Icon color={text} name={icon} /> : null)}
          <Text style={[styles.title, { color: text }]}>{title}</Text>
        </>
      )}
    </Touch>
  );
}

const height = Platform.OS === "ios" ? 52 : 56;

const styles = StyleSheet.create({
  button: {
    minHeight: height,
    borderRadius: height / 2,
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    overflow: "hidden",
  },
  plain: { minHeight: 48 },
  disabled: { opacity: 0.5 },
  title: { fontSize: Platform.OS === "ios" ? 17 : 16, fontWeight: weight.strong, textAlign: "center", flexShrink: 1 },
});
