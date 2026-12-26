import { type PropsWithChildren, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, FadeOut, useReducedMotion, withTiming } from "react-native-reanimated";

import { useColors } from "@/theme";

import { Light } from "./Light";
import { PlantDrawing } from "./PlantDrawing";
import { STAGE } from "./plantShape";

/** The size of the pot on the start screen of the system: `imageWidth` in app.json. */
const START_SIZE = 200;
const START_TIME = 1200;

let started = false;

/** True one time, for the first screen after the start of the app. */
function takeStart() {
  if (started) return false;
  started = true;
  return true;
}

/** The plant of the first screen. The pot goes from the center of the start screen to its place while it grows. */
export function StartPlant({ size }: { size: number }) {
  const [first] = useState(takeStart);

  function fromStartScreen(place: {
    targetGlobalOriginX: number;
    targetGlobalOriginY: number;
    windowWidth: number;
    windowHeight: number;
  }) {
    "worklet";
    const x = place.windowWidth / 2 - (place.targetGlobalOriginX + size / 2);
    const y = place.windowHeight / 2 - (place.targetGlobalOriginY + size / 2);
    const slow = { duration: START_TIME * 0.7, easing: Easing.inOut(Easing.cubic) };
    return {
      initialValues: { transform: [{ translateX: x }, { translateY: y }, { scale: START_SIZE / size }] },
      animations: {
        transform: [
          { translateX: withTiming(0, slow) },
          { translateY: withTiming(0, slow) },
          { scale: withTiming(1, slow) },
        ],
      },
    };
  }

  return (
    <Animated.View entering={first ? fromStartScreen : undefined}>
      <PlantDrawing from={0} fullTime={first ? START_TIME : undefined} size={size} stage={STAGE.flowers} sways />
    </Animated.View>
  );
}

/**
 * Lets the plant grow above the app one time after the start. A touch goes to the app and ends it.
 * `shows` is false when the first screen has a `StartPlant`.
 */
export function StartCover({ shows, children }: PropsWithChildren<{ shows: boolean }>) {
  const still = useReducedMotion();
  const [visible, setVisible] = useState(() => shows && takeStart() && !still);

  useEffect(() => {
    if (!visible) return;
    const end = setTimeout(() => setVisible(false), START_TIME);
    return () => clearTimeout(end);
  }, [visible]);

  return (
    <View onTouchStart={visible ? () => setVisible(false) : undefined} style={styles.fill}>
      {children}
      {visible ? <Cover /> : null}
    </View>
  );
}

function Cover() {
  const colors = useColors();
  return (
    <Animated.View
      exiting={FadeOut.duration(280)}
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: colors.background }]}
    >
      <Light strength="strong" />
      <PlantDrawing from={0} fullTime={START_TIME} size={START_SIZE} stage={STAGE.flowers} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  cover: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
});
