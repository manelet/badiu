import { type ComponentRef, useEffect, useRef } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";

import { PlantDrawing } from "@/components/PlantDrawing";
import { STAGE } from "@/components/plantShape";
import { t } from "@/i18n";
import { useColors } from "@/theme";

import { LocalPhoto, PhotoImage } from "./PhotoImage";
import type { PagerItem } from "./usePlantPhotos";

type Props = {
  items: PagerItem[];
  index: number;
  onChange: (index: number) => void;
  /** The name of the plant, for screen readers. */
  name: string;
  height: number;
};

/** The photos of a plant, one for each page. The dots show the place. */
export function PhotoPager({ items, index, onChange, name, height }: Props) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const pager = useRef<ComponentRef<typeof ScrollView>>(null);
  const position = useRef(0);

  // Follows a change that did not come from a swipe: a new photo, a new main photo, or a turn of the phone.
  useEffect(() => {
    if (position.current !== index * width) pager.current?.scrollTo({ x: index * width, animated: false });
    position.current = index * width;
  }, [index, width]);

  if (!items.length) {
    return (
      <View style={[styles.drawing, { height, backgroundColor: colors.tint }]}>
        <PlantDrawing size={height * 0.6} stage={STAGE.leaves} />
      </View>
    );
  }

  const label = (number: number) => {
    const photoOf = t("photoOf", { name });
    return items.length > 1 ? `${photoOf}. ${t("photoNumber", { number, total: items.length })}` : photoOf;
  };

  return (
    <View>
      <ScrollView
        horizontal
        onMomentumScrollEnd={({ nativeEvent }) => {
          position.current = nativeEvent.contentOffset.x;
          onChange(Math.round(nativeEvent.contentOffset.x / width));
        }}
        pagingEnabled
        ref={pager}
        showsHorizontalScrollIndicator={false}
        testID="photos"
      >
        {items.map(({ key, photo, local }, place) =>
          photo ? (
            <PhotoImage key={key} label={label(place + 1)} local={local} photo={photo} style={{ width, height }} />
          ) : (
            <LocalPhoto key={key} label={label(place + 1)} style={{ width, height }} uri={local!} />
          ),
        )}
      </ScrollView>
      {items.length > 1 ? (
        <View pointerEvents="none" style={styles.dots}>
          {items.map(({ key }, place) => (
            <View key={key} style={[styles.dot, place === index && styles.current]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  drawing: { alignItems: "center", justifyContent: "flex-end", paddingBottom: 40 },
  dots: {
    position: "absolute",
    left: 24,
    right: 24,
    bottom: 44,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 7,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
    opacity: 0.6,
    boxShadow: "0 0 3px rgba(0,0,0,0.4)",
  },
  current: { width: 20, opacity: 1 },
});
