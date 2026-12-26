import { Stack, useRouter } from "expo-router";
import { Platform, StyleSheet, Text, View } from "react-native";

import { barIcons } from "@/components/barIcons";
import { EmptyState } from "@/components/EmptyState";
import { HeaderActions } from "@/components/HeaderActions";
import { Page } from "@/components/Page";
import { QueryState } from "@/components/QueryState";
import { PlantCard } from "@/features/plants/PlantCard";
import { usePlants } from "@/features/plants/queries";
import { t } from "@/i18n";
import { queryClient } from "@/lib/queryClient";
import { useColors, useLargeText } from "@/theme";

import { ACTION_SPACE, MainAction } from "./MainAction";
import { useGarden } from "./queries";

type Props = {
  gardenId: string;
  /** The only garden is also the start screen, so it has the account button and "add a garden". */
  isHome?: boolean;
};

/** One garden with its plants. */
export function GardenView({ gardenId, isHome = false }: Props) {
  const router = useRouter();
  const colors = useColors();
  const oneColumn = useLargeText();
  const garden = useGarden(gardenId);
  const plants = usePlants(gardenId);
  const isEmpty = plants.data?.length === 0;

  return (
    <>
      <Page
        light={isEmpty ? "strong" : "quiet"}
        onRefresh={() => queryClient.refetchQueries({ type: "active" })}
        style={{ paddingBottom: ACTION_SPACE }}
      >
        {garden.data && Platform.OS === "ios" ? (
          <Text style={[styles.place, { color: colors.muted }]}>{garden.data.placeName}</Text>
        ) : null}
        {!garden.data ? <QueryState query={garden} /> : !plants.data ? <QueryState query={plants} /> : null}
        {garden.data && isEmpty ? <EmptyState text={t("noPlants")} /> : null}
        <View style={styles.grid}>
          {plants.data?.map((plant) => (
            <View key={plant.id} style={oneColumn ? styles.fullWidth : styles.halfWidth}>
              <PlantCard plant={plant} />
            </View>
          ))}
        </View>
      </Page>
      <Stack.Title large>{garden.data?.name ?? ""}</Stack.Title>
      <HeaderActions>
        <Stack.Toolbar.Button
          accessibilityLabel={t("settings")}
          hidden={!isHome}
          icon={barIcons.person}
          onPress={() => router.push("/settings")}
        />
        <Stack.Toolbar.Menu accessibilityLabel={t("moreOptions")} icon={barIcons.more}>
          <Stack.Toolbar.MenuAction
            icon={barIcons.edit}
            onPress={() => router.push({ pathname: "/gardens/[gardenId]/edit", params: { gardenId } })}
          >
            {t("editGarden")}
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction hidden={!isHome} icon={barIcons.add} onPress={() => router.push("/gardens/new")}>
            {t("newGarden")}
          </Stack.Toolbar.MenuAction>
        </Stack.Toolbar.Menu>
      </HeaderActions>
      <MainAction
        onPress={() => router.push({ pathname: "/plants/add", params: { gardenId } })}
        title={t("addPlant")}
      />
    </>
  );
}

const ios = Platform.OS === "ios";

const styles = StyleSheet.create({
  place: { fontSize: 17, lineHeight: 22, paddingHorizontal: 20 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: ios ? 18 : 16,
    paddingHorizontal: (ios ? 20 : 16) - 6,
    paddingTop: ios ? 18 : 8,
  },
  halfWidth: { width: "50%", paddingHorizontal: 6 },
  fullWidth: { width: "100%", paddingHorizontal: 6 },
});
