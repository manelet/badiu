import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { Card } from "@/components/Card";
import { Message } from "@/components/Message";
import { t } from "@/i18n";
import { useColors } from "@/theme";

const BARS = ["100%", "100%", "62%"] as const;

/** Takes the place of the species sheet while the AI writes it. */
export function SheetProgress() {
  const colors = useColors();
  const move = useSharedValue(0);

  useEffect(() => {
    move.set(withRepeat(withTiming(1, { duration: 2400, easing: Easing.linear }), -1));
    return () => move.set(0);
  }, [move]);

  const shine = useAnimatedStyle(() => ({
    transform: [{ translateX: `${interpolate(move.get(), [0, 1], [-100, 100])}%` }],
  }));

  return (
    <Card>
      <Message text={t("preparingSheet")} />
      {BARS.map((width, index) => (
        <View key={index} style={[styles.bar, { width, backgroundColor: colors.fill }]}>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { backgroundImage: `linear-gradient(90deg, ${colors.fill}, ${colors.tint}, ${colors.fill})` },
              shine,
            ]}
          />
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({ bar: { height: 12, borderRadius: 6, marginTop: 12, overflow: "hidden" } });
