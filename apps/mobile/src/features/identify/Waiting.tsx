import { Stack } from "expo-router";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Light } from "@/components/Light";
import { PlantDrawing } from "@/components/PlantDrawing";
import { STAGE } from "@/components/plantShape";
import { LocalPhoto } from "@/features/photos/PhotoImage";
import { t } from "@/i18n";
import { useColors } from "@/theme";

/** From the bud to the open flowers, and a moment to look at them. */
export const FLOWER_TIME = 1000;

/** The photo while the app looks for the name. The plant grows to a bud, and `answered` opens the flowers. */
export function Waiting({ uri, answered }: { uri: string; answered: boolean }) {
  const colors = useColors();
  const { top, bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <ScrollView
      alwaysBounceVertical={false}
      contentContainerStyle={[styles.page, { paddingTop: top + 56, paddingBottom: bottom + 16 }]}
      contentInsetAdjustmentBehavior="never"
    >
      <Light breathes={!answered} strength="strong" />
      <View style={styles.shadow}>
        <LocalPhoto label={t("yourPhoto")} style={[styles.photo, { height: Math.min(322, height * 0.37) }]} uri={uri} />
      </View>
      <PlantDrawing
        from={0}
        fullTime={answered ? 2400 : 3600}
        size={Math.min(190, height * 0.22)}
        stage={answered ? STAGE.flowers : STAGE.bud}
        sways
      />
      <Text accessibilityLiveRegion="polite" style={[styles.text, { color: colors.text }]}>
        {t("identifying")}
      </Text>
      <Stack.Screen options={{ title: "", headerTransparent: true }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, alignItems: "center", paddingHorizontal: 24, gap: 14 },
  shadow: { borderRadius: 36, boxShadow: "0 24px 50px -22px rgba(0,0,0,0.5)" },
  photo: { width: 290, borderRadius: 36 },
  text: { fontSize: 19, lineHeight: 27, maxWidth: 310, textAlign: "center" },
});
