import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { type ColorValue, Platform, StyleSheet, useWindowDimensions } from "react-native";

type Names = Exclude<SymbolViewProps["name"], string>;

/** One name for the same symbol of each system. */
const ICONS = {
  add: { ios: "plus", android: "add" },
  camera: { ios: "camera", android: "photo_camera" },
  check: { ios: "checkmark", android: "check" },
  forward: { ios: "chevron.forward", android: "chevron_right" },
  globe: { ios: "globe", android: "language" },
  height: { ios: "arrow.up.and.down", android: "height" },
  location: { ios: "location", android: "my_location" },
  mail: { ios: "envelope", android: "mail" },
  photos: { ios: "photo", android: "image" },
  place: { ios: "mappin.and.ellipse", android: "location_on" },
  sparkle: { ios: "sparkles", android: "auto_awesome" },
  sun: { ios: "sun.max", android: "light_mode" },
  temperature: { ios: "thermometer.medium", android: "device_thermostat" },
  water: { ios: "drop", android: "water_drop" },
} satisfies Record<string, Names>;

export type IconName = keyof typeof ICONS;

/** Larger icons take the place of the text. */
const MAX_GROWTH = 1.5;

/** A symbol of the system. It has no label, so use it next to a text or in a control with a label. */
export function Icon({ name, color, size = 24 }: { name: IconName; color: ColorValue; size?: number }) {
  const { fontScale } = useWindowDimensions();
  const box = size * Math.max(1, Math.min(fontScale, MAX_GROWTH));
  // On Android a symbol is a letter, and the system makes it larger with the text.
  const letter = Platform.OS === "android" ? box / fontScale : box;
  return (
    <SymbolView name={ICONS[name]} size={letter} style={[styles.box, { width: box, height: box }]} tintColor={color} />
  );
}

const styles = StyleSheet.create({ box: { alignItems: "center", justifyContent: "center" } });
