import { Stack, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import { barIcons } from "@/components/barIcons";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { HeaderActions } from "@/components/HeaderActions";
import { Page } from "@/components/Page";
import { QueryState } from "@/components/QueryState";
import { GardenCard } from "@/features/gardens/GardenCard";
import { GardenView } from "@/features/gardens/GardenView";
import { useGardens } from "@/features/gardens/queries";
import { t } from "@/i18n";
import { queryClient } from "@/lib/queryClient";

export default function Home() {
  const router = useRouter();
  const gardens = useGardens();
  const { data } = gardens;
  const addGarden = () => router.push("/gardens/new");

  // With only one garden, the list has no use.
  if (data?.length === 1) return <GardenView gardenId={data[0].id} isHome />;

  return (
    <>
      <Page
        light={data?.length === 0 ? "strong" : "quiet"}
        onRefresh={() => queryClient.refetchQueries({ type: "active" })}
      >
        {!data ? <QueryState query={gardens} /> : null}
        {data?.length === 0 ? (
          <EmptyState text={t("noGardens")}>
            <Button icon="add" onPress={addGarden} title={t("firstGarden")} />
          </EmptyState>
        ) : null}
        {data?.length ? (
          <View style={styles.list}>
            {data.map((garden) => (
              <GardenCard garden={garden} key={garden.id} />
            ))}
          </View>
        ) : null}
      </Page>
      <Stack.Title large>{t("myGardens")}</Stack.Title>
      <HeaderActions>
        <Stack.Toolbar.Button
          accessibilityLabel={t("newGarden")}
          hidden={!data?.length}
          icon={barIcons.add}
          onPress={addGarden}
        />
        <Stack.Toolbar.Button
          accessibilityLabel={t("settings")}
          icon={barIcons.person}
          onPress={() => router.push("/settings")}
        />
      </HeaderActions>
    </>
  );
}

const styles = StyleSheet.create({ list: { gap: 16, paddingHorizontal: 16, paddingTop: 18 } });
