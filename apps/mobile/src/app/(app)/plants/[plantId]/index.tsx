import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { barIcons } from "@/components/barIcons";
import { Button } from "@/components/Button";
import { Card, CardTitle } from "@/components/Card";
import { Message } from "@/components/Message";
import { PageTitle } from "@/components/PageTitle";
import { PhotoPage } from "@/components/PhotoPage";
import { PlantDrawing } from "@/components/PlantDrawing";
import { STAGE } from "@/components/plantShape";
import { QueryState } from "@/components/QueryState";
import { ZoomTarget } from "@/components/ZoomLink";
import { useGarden } from "@/features/gardens/queries";
import { PhotoPager } from "@/features/photos/PhotoPager";
import { PickError } from "@/features/photos/PickButtons";
import { usePlantPhotos } from "@/features/photos/usePlantPhotos";
import { FactRows } from "@/features/plants/Facts";
import { FirstQuestions } from "@/features/plants/FirstQuestions";
import { plantPlace } from "@/features/plants/labels";
import { type Plant, useFetchSpecies, usePlant, useSpeciesRequest } from "@/features/plants/queries";
import { SheetProgress } from "@/features/plants/SheetProgress";
import { SpeciesSheet } from "@/features/plants/SpeciesSheet";
import { t } from "@/i18n";
import { formatDate } from "@/lib/dates";
import { queryClient } from "@/lib/queryClient";
import { useColors, weight } from "@/theme";

const refetch = () => queryClient.refetchQueries({ type: "active" });

export default function PlantScreen() {
  // `saved` is there when the plant comes from a photo a moment ago.
  const { plantId, saved } = useLocalSearchParams<{ plantId: string; saved?: string }>();
  const plant = usePlant(plantId);
  if (plant.data) return <Details isNew={Boolean(saved)} plant={plant.data} />;
  return (
    <PhotoPage onRefresh={refetch} photo={null} photoHeight={200}>
      <QueryState query={plant} />
    </PhotoPage>
  );
}

function Details({ plant, isNew }: { plant: Plant; isNew: boolean }) {
  const router = useRouter();
  const photos = usePlantPhotos(plant);
  const { upload, pick } = photos;
  const photoHeight = isNew ? 340 : 455;

  const actions = [
    <Stack.Toolbar.Menu accessibilityLabel={t("addPhoto")} icon={barIcons.addPhoto} key="add">
      <Stack.Toolbar.MenuAction
        disabled={upload.isPending}
        icon={barIcons.addPhoto}
        onPress={() => pick.mutate("camera")}
      >
        {t("takePhoto")}
      </Stack.Toolbar.MenuAction>
      <Stack.Toolbar.MenuAction
        disabled={upload.isPending}
        icon={barIcons.photos}
        onPress={() => pick.mutate("library")}
      >
        {t("choosePhoto")}
      </Stack.Toolbar.MenuAction>
    </Stack.Toolbar.Menu>,
    <Stack.Toolbar.Menu accessibilityLabel={t("moreOptions")} icon={barIcons.more} key="more">
      <Stack.Toolbar.MenuAction hidden={!photos.makeAvatar} icon={barIcons.star} onPress={photos.makeAvatar}>
        {t("useAsAvatar")}
      </Stack.Toolbar.MenuAction>
      <Stack.Toolbar.MenuAction
        icon={barIcons.edit}
        onPress={() => router.push({ pathname: "/plants/[plantId]/edit", params: { plantId: plant.id } })}
      >
        {t("editPlant")}
      </Stack.Toolbar.MenuAction>
      <Stack.Toolbar.MenuAction
        destructive
        hidden={!photos.askToDelete}
        icon={barIcons.delete}
        onPress={photos.askToDelete}
      >
        {t("deletePhoto")}
      </Stack.Toolbar.MenuAction>
    </Stack.Toolbar.Menu>,
  ];

  return (
    <PhotoPage
      actions={actions}
      onRefresh={refetch}
      photo={
        <ZoomTarget>
          <View>
            <PhotoPager
              height={photoHeight}
              index={photos.index}
              items={photos.items}
              name={plant.nickname}
              onChange={photos.select}
            />
          </View>
        </ZoomTarget>
      }
      photoHeight={photoHeight}
      rises={isNew}
    >
      {isNew ? <Saved /> : null}
      <PageTitle
        detail={isNew ? plant.scientificName : plantPlace(plant)}
        detailStyle={isNew && styles.italic}
        title={plant.nickname}
      />
      {upload.isPending ? <Message text={t("sendingPhoto")} /> : null}
      {upload.error ? (
        <>
          <Message error={upload.error} />
          <Button kind="soft" onPress={photos.sendAgain} title={t("sendPhotoAgain")} />
        </>
      ) : null}
      <PickError error={pick.error} />
      <Message error={photos.error} />
      {isNew ? <FirstQuestions plant={plant} /> : null}
      <Sheet plant={plant} />
      {plant.plantedAt ? (
        <Card style={styles.rows}>
          <FactRows rows={[{ label: t("plantedAt"), value: formatDate(plant.plantedAt) }]} />
        </Card>
      ) : null}
      {plant.notes ? <Notes text={plant.notes} /> : null}
    </PhotoPage>
  );
}

function Saved() {
  const { accent } = useColors();
  return (
    <View style={styles.saved}>
      <PlantDrawing from={0.62} size={60} stage={STAGE.flowers} />
      <Text accessibilityLiveRegion="polite" style={[styles.savedText, { color: accent }]}>
        {t("saved")}
      </Text>
    </View>
  );
}

function Sheet({ plant }: { plant: Plant }) {
  const garden = useGarden(plant.garden);
  const request = useSpeciesRequest(plant.id);
  const fetchSpecies = useFetchSpecies();
  const species = plant.expand?.species;

  if (species) return <SpeciesSheet species={species} latitude={garden.data?.latitude ?? 0} />;
  if (request.isPending) return <SheetProgress />;
  if (!plant.scientificName) return <Message text={t("needsScientificName")} />;
  return (
    <>
      <Message error={request.error} />
      <Button
        onPress={() => fetchSpecies.mutate({ plantId: plant.id, scientificName: plant.scientificName })}
        title={t("completeSheet")}
      />
    </>
  );
}

function Notes({ text }: { text: string }) {
  const colors = useColors();
  return (
    <Card style={styles.notes}>
      <CardTitle>{t("notes")}</CardTitle>
      <Text style={[styles.text, { color: colors.text }]}>{text}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  italic: { fontStyle: "italic" },
  saved: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: -8, marginBottom: -10, marginLeft: -6 },
  savedText: { fontSize: 17, lineHeight: 22, fontWeight: weight.strong, flexShrink: 1 },
  rows: { paddingTop: 6, paddingBottom: 8 },
  notes: { gap: 5 },
  text: { fontSize: 16, lineHeight: 23 },
});
