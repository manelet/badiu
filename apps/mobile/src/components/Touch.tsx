import { Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { useColors } from "@/theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, "style"> & {
  style?: StyleProp<ViewStyle>;
  ripple?: string;
  /** False when something that is disabled must keep its colors, for example during a save. */
  pale?: boolean;
};

/** Something to touch. It answers as the system does: a ripple on Android, and a small spring on iOS. */
export function Touch({ style, ripple, disabled, pale = true, ...props }: Props) {
  const colors = useColors();
  const still = useReducedMotion() || Platform.OS !== "ios";
  const pressed = useSharedValue(0);
  const full = disabled && pale ? 0.5 : 1;
  const spring = useAnimatedStyle(() =>
    still
      ? { opacity: full - 0.3 * pressed.get() }
      : { opacity: full, transform: [{ scale: 1 - 0.035 * pressed.get() }] },
  );
  const answers = Platform.OS === "ios";

  return (
    <AnimatedPressable
      accessibilityRole="button"
      android_ripple={{ color: ripple ?? colors.ripple, foreground: true }}
      disabled={disabled}
      onPressIn={answers ? () => pressed.set(withTiming(1, { duration: 120 })) : undefined}
      onPressOut={answers ? () => pressed.set(withSpring(0, { damping: 14, stiffness: 320 })) : undefined}
      style={[style, spring]}
      {...props}
    />
  );
}
