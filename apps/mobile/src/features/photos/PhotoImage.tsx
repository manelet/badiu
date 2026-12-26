import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/theme";

import type { PlantPhoto } from "./avatar";
import { usePhotoSource } from "./queries";

/** The large photo of a plant. */
export function PhotoImage({ photo, label }: { photo: PlantPhoto; label: string }) {
  const colors = useColors();
  return (
    <Image
      accessible
      accessibilityLabel={label}
      contentFit="cover"
      source={usePhotoSource(photo, "800x0")}
      style={[styles.large, { backgroundColor: colors.border }]}
    />
  );
}

/** A photo that is still only on this phone. */
export function LocalPhoto({ uri, label }: { uri: string; label: string }) {
  return <Image accessible accessibilityLabel={label} contentFit="cover" source={{ uri }} style={styles.large} />;
}

/** A small square photo, or a plant pot when there is none. */
export function Thumbnail({ photo, size = 56 }: { photo: PlantPhoto | null; size?: number }) {
  const colors = useColors();
  const source = usePhotoSource(photo, "200x200");
  const box = [styles.small, { width: size, height: size, backgroundColor: colors.border }];
  if (photo) return <Image contentFit="cover" source={source} style={box} />;
  return (
    <View style={box}>
      <Text style={styles.pot}>🪴</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  large: { width: "100%", aspectRatio: 4 / 3, borderRadius: 14 },
  small: { borderRadius: 10, alignItems: "center", justifyContent: "center" },
  pot: { fontSize: 26 },
});
