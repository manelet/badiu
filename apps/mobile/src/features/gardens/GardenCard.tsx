import { useRouter } from "expo-router";
import { Platform, StyleSheet, Text, View } from "react-native";

import { Card } from "@/components/Card";
import { Icon } from "@/components/Icon";
import { PlantDrawing } from "@/components/PlantDrawing";
import { STAGE } from "@/components/plantShape";
import { Touch } from "@/components/Touch";
import { PhotoImage } from "@/features/photos/PhotoImage";
import { t } from "@/i18n";
import { useColors, weight } from "@/theme";

import type { GardenSummary } from "./queries";

/** A garden with the photos of its first plants. */
export function GardenCard({ garden }: { garden: GardenSummary }) {
  const colors = useColors();
  const router = useRouter();
  const count = t("plantCount", { count: garden.plantCount });
  return (
    <Card style={styles.card}>
      <Touch
        accessibilityLabel={`${garden.name}, ${garden.placeName}, ${count}`}
        onPress={() => router.push({ pathname: "/gardens/[gardenId]", params: { gardenId: garden.id } })}
        style={styles.touch}
      >
        <Collage garden={garden} />
        <View style={styles.row}>
          <View style={styles.texts}>
            <Text style={[styles.name, { color: colors.text }]}>{garden.name}</Text>
            <Text style={[styles.detail, { color: colors.muted }]}>{`${garden.placeName} · ${count}`}</Text>
          </View>
          {Platform.OS === "ios" ? <Icon color={colors.muted} name="forward" size={18} /> : null}
        </View>
      </Touch>
    </Card>
  );
}

function Collage({ garden: { photos, plantCount } }: { garden: GardenSummary }) {
  const colors = useColors();
  const [first, ...others] = photos;
  if (!first) {
    return (
      <View style={[styles.collage, styles.drawing, { backgroundColor: colors.tint }]}>
        <PlantDrawing size={190} stage={plantCount ? STAGE.leaves : STAGE.sprout} />
      </View>
    );
  }
  return (
    <View style={styles.collage}>
      <PhotoImage photo={first} style={styles.first} />
      {others.length ? (
        <View style={styles.others}>
          {others.map((photo) => (
            <PhotoImage key={photo.id} photo={photo} style={styles.other} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 28, paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0 },
  touch: { borderRadius: 28, overflow: "hidden" },
  collage: { height: 206, flexDirection: "row", gap: 3 },
  drawing: { alignItems: "center", justifyContent: "center" },
  first: { flex: 2 },
  others: { flex: 1, gap: 3 },
  other: { flex: 1 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 18,
    paddingRight: 14,
    paddingTop: 13,
    paddingBottom: 15,
  },
  texts: { flex: 1 },
  name: { fontSize: 20, lineHeight: 26, fontWeight: weight.strong },
  detail: { fontSize: 15, lineHeight: 20 },
});
