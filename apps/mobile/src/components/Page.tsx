import { Stack } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { type PropsWithChildren, useState } from "react";
import { Platform, RefreshControl, ScrollView, type StyleProp, StyleSheet, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/theme";

import { Light } from "./Light";

const ios = Platform.OS === "ios";
const IOS_BAR = 44;
const IOS_LARGE_TITLE = 52;

type Props = PropsWithChildren<{
  light?: "quiet" | "strong";
  onRefresh: () => Promise<unknown>;
  style?: StyleProp<ViewStyle>;
}>;

/** A page with a title in the bar of the system. It scrolls, and pulls down to load again. */
export function Page({ children, light = "quiet", onRefresh, style }: Props) {
  const colors = useColors();
  const { top, bottom } = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const [refreshing, setRefreshing] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  async function refresh() {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  }

  return (
    <>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: ios ? 0 : headerHeight, paddingBottom: ios ? 24 : bottom + 24 },
          style,
        ]}
        contentInsetAdjustmentBehavior="automatic"
        onScroll={ios ? undefined : ({ nativeEvent }) => setScrolled(nativeEvent.contentOffset.y > 4)}
        refreshControl={
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={refresh}
            progressBackgroundColor={colors.card}
            progressViewOffset={ios ? undefined : headerHeight}
            refreshing={refreshing}
            tintColor={colors.accent}
          />
        }
        style={{ backgroundColor: colors.background }}
      >
        <Light offset={ios ? top + IOS_BAR + IOS_LARGE_TITLE : 0} strength={light} />
        {children}
      </ScrollView>
      {/* iOS does this itself. On Android, the light goes behind the bar until the page scrolls. */}
      {ios ? null : (
        <Stack.Screen
          options={{
            headerTransparent: true,
            headerStyle: { backgroundColor: scrolled ? colors.background : "transparent" },
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({ content: { flexGrow: 1 } });
