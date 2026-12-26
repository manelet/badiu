import { Button, Host } from "@expo/ui/swift-ui";
import { buttonStyle, controlSize, font, foregroundStyle, tint } from "@expo/ui/swift-ui/modifiers";
import { isGlassEffectAPIAvailable } from "expo-glass-effect";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/theme";

type Props = { title: string; onPress: () => void };

/** The free space below the last row, so that the button does not cover it. */
export const ACTION_SPACE = 96;

/**
 * The main action of a screen: the prominent button of the system, above the content.
 * A button of the bottom bar shows an icon or a text, but not the two.
 */
export function MainAction({ title, onPress }: Props) {
  const colors = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.dock, { paddingBottom: bottom }]}>
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundImage: `linear-gradient(${colors.background}00, ${colors.background} 88%)` },
        ]}
      />
      <Host matchContents>
        <Button
          label={title}
          modifiers={[
            buttonStyle(isGlassEffectAPIAvailable() ? "glassProminent" : "borderedProminent"),
            controlSize("extraLarge"),
            font({ size: 17, weight: "semibold" }),
            foregroundStyle(colors.onAccent),
            tint(colors.accent),
          ]}
          onPress={onPress}
          systemImage="camera"
        />
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 130,
    alignItems: "center",
    justifyContent: "flex-end",
  },
});
