import { type ReactNode, type Ref, useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedProps,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  type ColumnMajorTransformMatrix,
  Defs,
  Ellipse,
  G,
  type GProps,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

import {
  eye,
  FLOWERS,
  flower,
  LEAVES,
  leaf,
  leafPath,
  PETALS,
  petal,
  petalPath,
  seed,
  soil,
  STEMS,
  stem,
  wind,
} from "./plantShape";

type GroupProps = GProps & { matrix?: number[]; ref?: Ref<G<unknown>> };

/**
 * A group with its place as a matrix. Reanimated changes the native `matrix`, but `G` reads only `transform`:
 * without this, a part is not in its place in the first frame, or when React draws it again.
 */
function Group({ matrix, ...props }: GroupProps) {
  return <G {...props} transform={matrix as ColumnMajorTransformMatrix} />;
}

const AnimatedGroup = Animated.createAnimatedComponent(Group);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

const WIND_TIME = 6000;

type Props = {
  size: number;
  /** Where the plant stops to grow: one of `STAGE`. When it changes, the plant grows from where it is. */
  stage: number;
  /** Where the plant starts to grow. Without it, the plant is complete from the first frame. */
  from?: number;
  /** The time from the seed (0) to the flowers (1), in milliseconds. */
  fullTime?: number;
  /** Moves a little in the wind. Give false when another screen is on top. */
  sways?: boolean;
};

/** The logo of badiu, which can grow. It only decorates, so screen readers do not see it. */
export function PlantDrawing({ size, stage, from = stage, fullTime = 2600, sways = false }: Props) {
  const t = useSharedValue(from);
  const windPhase = useSharedValue(0);

  // With "Reduce motion", Reanimated goes to the last value immediately.
  useEffect(() => {
    t.set(withTiming(stage, { duration: Math.abs(stage - t.get()) * fullTime, easing: Easing.linear }));
  }, [t, stage, fullTime]);

  useEffect(() => {
    if (!sways) return;
    windPhase.set(0);
    windPhase.set(withRepeat(withTiming(2 * Math.PI, { duration: WIND_TIME, easing: Easing.linear }), -1));
    return () => windPhase.set(withTiming(0));
  }, [windPhase, sways]);

  const sway = useDerivedValue(() => Math.sin(windPhase.get()) * 1.7 * Math.min(1, t.get() * 1.6));
  const growth = { t, sway };
  const soilProps = useAnimatedProps(() => ({ cy: soil(t.get()) }));
  const seedProps = useAnimatedProps(() => seed(t.get()));

  return (
    <Svg
      accessibilityElementsHidden
      height={size}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.drawing}
      viewBox="0 0 240 240"
      width={size}
    >
      <Gradients />
      <Ellipse cx={112} cy={217} fill="#2A1B10" opacity={0.16} rx={50} ry={6} />
      <Part
        {...growth}
        matrix={(_t, sway) => {
          "worklet";
          return wind(sway);
        }}
      >
        {STEMS.map(({ d }, index) => (
          <Stem key={d} index={index} t={t} />
        ))}
        {LEAVES.map((shape, index) => (
          <Part
            {...growth}
            key={`${shape.x},${shape.y}`}
            matrix={(t, sway) => {
              "worklet";
              return leaf(index, t, sway);
            }}
          >
            <Path d={leafPath(shape, -1)} fill="url(#leafDark)" />
            <Path d={leafPath(shape, 1)} fill="url(#leafLight)" />
          </Part>
        ))}
        {FLOWERS.map(({ x, radius }, index) => (
          <Part
            {...growth}
            key={x}
            matrix={(t, sway) => {
              "worklet";
              return flower(index, t, sway);
            }}
          >
            {PETALS.map((angle) => (
              <Part
                {...growth}
                key={angle}
                matrix={(t) => {
                  "worklet";
                  return petal(index, angle, t);
                }}
              >
                <Path d={petalPath(radius)} fill="url(#petal)" />
              </Part>
            ))}
            <Part
              {...growth}
              matrix={(t) => {
                "worklet";
                return eye(index, t);
              }}
            >
              <Circle fill="#FFC95C" r={radius * 0.2} />
            </Part>
          </Part>
        ))}
      </Part>
      <AnimatedEllipse animatedProps={soilProps} cx={120} fill="#4A2F23" rx={38} ry={6} />
      <AnimatedGroup animatedProps={seedProps}>
        <Ellipse cx={0} cy={0} fill="#8A5A3A" rx={5} ry={7} />
      </AnimatedGroup>
      <Path d="M83 172H157L149.6 209.6A9 9 0 0 1 140.8 217H99.2A9 9 0 0 1 90.4 209.6Z" fill="url(#pot)" />
      <Path d="M83.6 175H156.4L155 182.5H85Z" fill="#7A3B25" opacity={0.32} />
      <Rect fill="url(#rim)" height={18} rx={6.5} width={86} x={77} y={158} />
    </Svg>
  );
}

type Growth = { t: SharedValue<number>; sway: SharedValue<number> };
type PartProps = Growth & { matrix: (t: number, sway: number) => number[]; children: ReactNode };

/**
 * A part of the drawing that turns, grows, and moves. `matrix` is a worklet.
 * It gets the numbers and not the shared values: Reanimated looks for those only in the function below,
 * and without them it draws the first frame and stops.
 */
function Part({ t, sway, matrix, children }: PartProps) {
  const animatedProps = useAnimatedProps(() => ({ matrix: matrix(t.get(), sway.get()) }));
  return <AnimatedGroup animatedProps={animatedProps}>{children}</AnimatedGroup>;
}

function Stem({ index, t }: { index: number; t: SharedValue<number> }) {
  const { d, width, length } = STEMS[index];
  const animatedProps = useAnimatedProps(() => stem(index, t.get()));
  return (
    <AnimatedPath
      animatedProps={animatedProps}
      d={d}
      fill="none"
      stroke="#3C8A54"
      strokeDasharray={[length, length * 1.2]}
      strokeLinecap="round"
      strokeWidth={width}
    />
  );
}

function Gradients() {
  return (
    <Defs>
      <LinearGradient id="pot" x1="0" x2="1" y1="0" y2="0">
        <Stop offset="0" stopColor="#A85A3E" />
        <Stop offset="0.55" stopColor="#C97550" />
        <Stop offset="1" stopColor="#E39A74" />
      </LinearGradient>
      <LinearGradient id="rim" x1="0" x2="1" y1="0" y2="0">
        <Stop offset="0" stopColor="#B96648" />
        <Stop offset="0.55" stopColor="#DB8A64" />
        <Stop offset="1" stopColor="#F0B08C" />
      </LinearGradient>
      <LinearGradient id="leafDark" x1="0" x2="0" y1="1" y2="0">
        <Stop offset="0" stopColor="#2B7549" />
        <Stop offset="1" stopColor="#4FA868" />
      </LinearGradient>
      <LinearGradient id="leafLight" x1="0" x2="0" y1="1" y2="0">
        <Stop offset="0" stopColor="#3A915A" />
        <Stop offset="1" stopColor="#86CC8E" />
      </LinearGradient>
      <RadialGradient cx="0" cy="0" gradientUnits="userSpaceOnUse" id="petal" r="30">
        <Stop offset="0.12" stopColor="#D92F55" />
        <Stop offset="0.55" stopColor="#F25C70" />
        <Stop offset="1" stopColor="#FF9C92" />
      </RadialGradient>
    </Defs>
  );
}

const styles = StyleSheet.create({ drawing: { overflow: "visible" } });
