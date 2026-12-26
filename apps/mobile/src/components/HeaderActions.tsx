import { Stack } from "expo-router";
import type { PropsWithChildren } from "react";
import { Platform } from "react-native";

import { useColors } from "@/theme";

type Props = PropsWithChildren<{
  side?: "left" | "right";
  /** Android: a circle behind each button, for a bar over a photo. iOS has its own glass. */
  circles?: boolean;
}>;

/** The buttons and menus of the bar. Use only `Stack.Toolbar.*` as children: the bar ignores other components. */
export function HeaderActions({ children, side = "right", circles = false }: Props) {
  const colors = useColors();
  if (Platform.OS === "ios") return <Stack.Toolbar placement={side}>{children}</Stack.Toolbar>;
  return (
    <Stack.Toolbar
      // The color of the menus. Without a color for the buttons, it is also a square behind each button.
      backgroundColor={colors.fill}
      buttonContainerColor={circles ? colors.background : "transparent"}
      placement={side}
      tintColor={colors.text}
    >
      {children}
    </Stack.Toolbar>
  );
}
