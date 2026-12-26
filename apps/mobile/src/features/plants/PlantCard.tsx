import { Platform, StyleSheet, Text, View } from "react-native";

import { PlantDrawing } from "@/components/PlantDrawing";
import { STAGE } from "@/components/plantShape";
import { Touch } from "@/components/Touch";
import { ZoomLink, ZoomSource } from "@/components/ZoomLink";
import { avatarPhoto } from "@/features/photos/avatar";
import { PhotoImage } from "@/features/photos/PhotoImage";
import { useColors, weight } from "@/theme";

import type { Plant } from "./queries";

/** A plant in the grid of its garden: the photo, the name, and the scientific name. */
export function PlantCard({ plant }: { plant: Plant }) {
  const colors = useColors();
  const photo = avatarPhoto(plant);
  return (
    <ZoomLink href={{ pathname: "/plants/[plantId]", params: { plantId: plant.id } }}>
      {/* The link gives the role "link", which is for web pages. */}
      <Touch
        accessibilityHint={plant.scientificName}
        accessibilityLabel={plant.nickname}
        role="button"
        style={styles.card}
      >
        <ZoomSource>
          {/* The router does not accept a list of styles here. */}
          <View style={StyleSheet.flatten([styles.photo, { backgroundColor: colors.tint }])}>
            {photo ? (
              <PhotoImage photo={photo} style={StyleSheet.absoluteFill} />
            ) : (
              <PlantDrawing size={170} stage={STAGE.leaves} />
            )}
          </View>
        </ZoomSource>
        <View style={styles.texts}>
          <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
            {plant.nickname}
          </Text>
          {plant.scientificName ? (
            <Text numberOfLines={1} style={[styles.scientific, { color: colors.muted }]}>
              {plant.scientificName}
            </Text>
          ) : null}
        </View>
      </Touch>
    </ZoomLink>
  );
}

const styles = StyleSheet.create({
  // The names are at the bottom of the card, so a large corner there cuts the ripple of Android at the first letter.
  card: Platform.select({
    ios: {},
    default: {
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      borderBottomLeftRadius: 8,
      borderBottomRightRadius: 8,
      overflow: "hidden",
    },
  }),
  photo: { height: 198, borderRadius: 24, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  texts: { paddingHorizontal: 4, paddingTop: 8 },
  name: { fontSize: Platform.OS === "ios" ? 17 : 16, lineHeight: 22, fontWeight: weight.strong },
  scientific: { fontSize: 14, lineHeight: 19, fontStyle: "italic" },
});
