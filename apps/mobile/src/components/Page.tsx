import { type PropsWithChildren, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/theme";

type Props = PropsWithChildren<{ header?: boolean; onRefresh: () => Promise<unknown> }>;

/** A page that scrolls. Pull down to load again. Set `header` when the screen has a navigation bar. */
export function Page({ children, header = false, onRefresh }: Props) {
  const colors = useColors();
  const { top, bottom } = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  }

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingTop: header ? 8 : top + 20, paddingBottom: bottom + 24 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} />}
      style={{ backgroundColor: colors.background }}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({ content: { paddingHorizontal: 20, gap: 16 } });
