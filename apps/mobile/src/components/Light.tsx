import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { useColors } from "@/theme";

type Props = {
  /** Strong when something starts or grows. Quiet on lists. */
  strength?: "quiet" | "strong";
  /** The light slowly changes its size while the app works. */
  breathes?: boolean;
  /** The space between the top of the screen and the parent, for example the navigation bar. */
  offset?: number;
};

const ease = Easing.inOut(Easing.ease);

/**
 * Two soft circles at the top of a screen: the sun from the right, and the leaves from the left.
 * Do not put it behind forms, long texts, or a large photo.
 */
export function Light({ strength = "quiet", breathes = false, offset = 0 }: Props) {
  const colors = useColors();
  const breath = useSharedValue(0);

  useEffect(() => {
    if (!breathes) return;
    breath.set(withRepeat(withTiming(1, { duration: 2300, easing: ease }), -1, true));
    return () => breath.set(withTiming(0));
  }, [breath, breathes]);

  const sun = useAnimatedStyle(() => ({
    opacity: interpolate(breath.get(), [0, 1], [1, 0.55]),
    transform: [{ scale: interpolate(breath.get(), [0, 1], [1, 1.18]) }],
  }));
  const leaves = useAnimatedStyle(() => ({
    opacity: interpolate(breath.get(), [0, 1], [1, 0.7]),
    transform: [{ scale: interpolate(breath.get(), [0, 1], [1, 0.86]) }],
  }));

  const place = styles[strength];
  return (
    <Animated.View pointerEvents="none" style={[styles.light, { top: -offset }, strength === "quiet" && styles.soft]}>
      <Animated.View style={[place.leaves, { backgroundImage: circle(colors.leaf) }, leaves]} />
      <Animated.View style={[place.sun, { backgroundImage: circle(colors.sun) }, sun]} />
    </Animated.View>
  );
}

/** Goes to the same color without opacity. "transparent" is black without opacity, and gives a gray edge. */
function circle(color: string) {
  return `radial-gradient(circle closest-side, ${color}, ${color.replace(/[\d.]+\)$/, "0)")})`;
}

const round = (size: number, top: number, side: { left: number } | { right: number }) =>
  ({ position: "absolute", width: size, height: size, top, ...side }) as const;

const styles = {
  ...StyleSheet.create({
    light: { position: "absolute", left: 0, right: 0, height: 1 },
    soft: { opacity: 0.62 },
  }),
  quiet: { sun: round(460, -230, { right: -190 }), leaves: round(420, -190, { left: -210 }) },
  strong: { sun: round(640, -190, { right: -250 }), leaves: round(600, 20, { left: -260 }) },
};
