import type { PropsWithChildren } from "react";
import { Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SheetColors, useColors, weight } from "@/theme";

const ios = Platform.OS === "ios";

/** The options for a screen that opens as a sheet of the system. */
export function useSheetOptions() {
  const { background } = useColors("sheet");
  return {
    presentation: "formSheet",
    headerShown: false,
    sheetAllowedDetents: "fitToContents",
    sheetGrabberVisible: true,
    sheetCornerRadius: ios ? undefined : 28,
    contentStyle: { backgroundColor: background },
  } as const;
}

/** The content of a sheet. It scrolls only when large text makes it taller than the screen. */
export function Sheet({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <SheetColors>
      <Content title={title}>{children}</Content>
    </SheetColors>
  );
}

function Content({ title, children }: PropsWithChildren<{ title: string }>) {
  const colors = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      alwaysBounceVertical={false}
      // iOS adds the safe area to the height of the sheet.
      contentContainerStyle={[styles.content, { paddingBottom: ios ? 16 : bottom + 16 }]}
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled"
    >
      {/* Android has no handle for this sheet. */}
      {ios ? null : <View style={[styles.handle, { backgroundColor: colors.muted }]} />}
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {title}
      </Text>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: ios ? 28 : 16, gap: 12 },
  handle: { alignSelf: "center", width: 32, height: 4, borderRadius: 2, opacity: 0.5, marginBottom: 8 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: weight.title },
});
