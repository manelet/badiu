import { useIsFocused } from "expo-router";
import type { PropsWithChildren } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/theme";

import { PlantDrawing } from "./PlantDrawing";
import { STAGE } from "./plantShape";

/** A sprout and one sentence, for a place that waits for its first plant. */
export function EmptyState({ text, children }: PropsWithChildren<{ text: string }>) {
  return (
    <View style={styles.box}>
      <PlantDrawing from={0} size={250} stage={STAGE.sprout} sways={useIsFocused()} />
      <Text style={[styles.text, { color: useColors().text }]}>{text}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
    paddingHorizontal: 24,
    paddingBottom: 60,
  },
  text: { fontSize: 18, lineHeight: 26, maxWidth: 300, textAlign: "center" },
});
