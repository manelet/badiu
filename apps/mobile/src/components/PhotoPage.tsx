import { Stack, useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { type PropsWithChildren, type ReactNode, useState } from "react";
import { Platform, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { t } from "@/i18n";
import { useColors } from "@/theme";

import { barIcons } from "./barIcons";
import { HeaderActions } from "./HeaderActions";

const ios = Platform.OS === "ios";
/** How much the page covers the photo. */
const OVERLAP = ios ? 32 : 28;

type Props = PropsWithChildren<{
  /** What is at the top, with the full width: a photo, or a drawing. */
  photo: ReactNode;
  photoHeight: number;
  /** Buttons for the bar. They get circles while they are above the photo. */
  actions?: ReactNode;
  onRefresh?: () => Promise<unknown>;
  /** The page comes up when the screen opens. */
  rises?: boolean;
}>;

/** A large photo behind the bar, and a page that covers its lower part. */
export function PhotoPage({ photo, photoHeight, actions, onRefresh, rises = false, children }: Props) {
  const colors = useColors();
  const router = useRouter();
  const isFocused = useIsFocused();
  const { top, bottom } = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [onPhoto, setOnPhoto] = useState(true);
  const pageStart = photoHeight - OVERLAP - top - 44;

  async function refresh() {
    setRefreshing(true);
    await onRefresh?.();
    setRefreshing(false);
  }

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        onScroll={({ nativeEvent }) => setOnPhoto(nativeEvent.contentOffset.y < pageStart)}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              colors={[colors.accent]}
              onRefresh={refresh}
              progressBackgroundColor={colors.card}
              progressViewOffset={top + 44}
              refreshing={refreshing}
              tintColor="#FFFFFF"
            />
          ) : undefined
        }
        scrollEventThrottle={32}
        style={{ backgroundColor: colors.background }}
      >
        <View style={{ height: photoHeight }}>{photo}</View>
        {/* The time and the battery of the phone are white here, so the photo must be dark behind them. */}
        <View pointerEvents="none" style={styles.shade} />
        <Animated.View
          entering={rises ? FadeInDown.duration(420) : undefined}
          style={[styles.page, { backgroundColor: colors.background, paddingBottom: bottom + 40 }]}
        >
          {children}
        </Animated.View>
      </ScrollView>
      {isFocused ? <StatusBar style={onPhoto ? "light" : "auto"} /> : null}
      <Stack.Screen
        options={{
          title: "",
          headerTransparent: true,
          headerStyle: ios ? undefined : { backgroundColor: onPhoto ? "transparent" : colors.background },
          headerBackVisible: ios,
        }}
      />
      {/* The back arrow of Android has no circle, so it is not clear above a photo. */}
      {ios ? null : (
        <HeaderActions circles={onPhoto} side="left">
          <Stack.Toolbar.Button
            accessibilityLabel={t("back")}
            icon={barIcons.back}
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          />
        </HeaderActions>
      )}
      {actions ? <HeaderActions circles={onPhoto}>{actions}</HeaderActions> : null}
    </>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  shade: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 130,
    backgroundImage: "linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0))",
  },
  page: {
    flexGrow: 1,
    marginTop: -OVERLAP,
    borderTopLeftRadius: OVERLAP,
    borderTopRightRadius: OVERLAP,
    paddingTop: 24,
    paddingHorizontal: ios ? 20 : 16,
    gap: 14,
  },
});
