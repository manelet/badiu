import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { formatDate } from "@/lib/dates";
import { Message } from "@/components/Message";
import { Page } from "@/components/Page";
import { QueryState } from "@/components/QueryState";
import { Title } from "@/components/Title";
import { useGarden } from "@/features/gardens/queries";
import { PhotoStrip } from "@/features/photos/PhotoStrip";
import { plantPlace } from "@/features/plants/labels";
import { type Plant, useFetchSpecies, usePlant, useSpeciesRequest } from "@/features/plants/queries";
import { SpeciesSheet } from "@/features/plants/SpeciesSheet";
import { t } from "@/i18n";
import { queryClient } from "@/lib/queryClient";
import { useColors } from "@/theme";

export default function PlantScreen() {
  const { plantId } = useLocalSearchParams<{ plantId: string }>();
  const plant = usePlant(plantId);
  return (
    <Page header onRefresh={() => queryClient.refetchQueries({ type: "active" })}>
      <Stack.Screen options={{ title: "" }} />
      {plant.data ? <Details plant={plant.data} /> : <QueryState query={plant} />}
    </Page>
  );
}

function Details({ plant }: { plant: Plant }) {
  const router = useRouter();
  const colors = useColors();
  return (
    <>
      <Title title={plant.nickname} subtitle={plantPlace(plant)} />
      <PhotoStrip plant={plant} />
      <Sheet plant={plant} />
      {plant.plantedAt ? (
        <Section title={t("plantedAt")} text={formatDate(plant.plantedAt)} color={colors.text} />
      ) : null}
      {plant.notes ? <Section title={t("notes")} text={plant.notes} color={colors.text} /> : null}
      <Button
        kind="plain"
        title={t("editPlant")}
        onPress={() => router.push({ pathname: "/plants/[plantId]/edit", params: { plantId: plant.id } })}
      />
    </>
  );
}

function Sheet({ plant }: { plant: Plant }) {
  const colors = useColors();
  const garden = useGarden(plant.garden);
  const request = useSpeciesRequest(plant.id);
  const fetchSpecies = useFetchSpecies();
  const species = plant.expand?.species;

  if (species) return <SpeciesSheet species={species} latitude={garden.data?.latitude ?? 0} />;
  if (request.isPending) {
    return (
      <View style={styles.pending}>
        <ActivityIndicator color={colors.accent} />
        <Message text={t("preparingSheet")} />
      </View>
    );
  }
  if (!plant.scientificName) return <Message text={t("needsScientificName")} />;
  return (
    <>
      <Message error={request.error} />
      <Button
        title={t("completeSheet")}
        onPress={() => fetchSpecies.mutate({ plantId: plant.id, scientificName: plant.scientificName })}
      />
    </>
  );
}

function Section({ title, text, color }: { title: string; text: string; color: string }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.heading, { color }]}>
        {title}
      </Text>
      <Text style={[styles.text, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pending: { flexDirection: "row", alignItems: "center", gap: 12, paddingRight: 32 },
  section: { gap: 4 },
  heading: { fontSize: 17, fontWeight: "600" },
  text: { fontSize: 16, lineHeight: 23 },
});
