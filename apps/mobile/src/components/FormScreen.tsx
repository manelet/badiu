import type { PropsWithChildren } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from "react-native";

import { useColors } from "@/theme";

/** A page that scrolls and keeps its fields above the keyboard. */
export function FormScreen({ children }: PropsWithChildren) {
  const colors = useColors();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "android" ? "height" : undefined}
      style={[styles.page, { backgroundColor: colors.background }]}
    >
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { padding: Platform.OS === "ios" ? 20 : 16, paddingBottom: 40, gap: 20 },
});
