import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator } from "react-native";

import { Button } from "@/components/Button";
import { FormScreen } from "@/components/FormScreen";
import { Message } from "@/components/Message";
import { CandidateList } from "@/features/identify/CandidateList";
import { type Candidate, useIdentify } from "@/features/identify/queries";
import { LocalPhoto } from "@/features/photos/PhotoImage";
import { PickButtons } from "@/features/photos/PickButtons";
import { useAddPhoto } from "@/features/photos/queries";
import { PlantForm } from "@/features/plants/PlantForm";
import type { Plant } from "@/features/plants/queries";
import { t } from "@/i18n";
import { errorCode } from "@/lib/errors";
import { useColors } from "@/theme";

/** From a photo to a saved plant: photo, possible species, form. */
export default function PlantFromPhoto() {
  const router = useRouter();
  const colors = useColors();
  const { gardenId } = useLocalSearchParams<{ gardenId: string }>();
  const identify = useIdentify();
  const addPhoto = useAddPhoto();
  const [form, setForm] = useState<Pick<Plant, "nickname" | "scientificName"> | null>(null);

  const photo = identify.variables;
  const candidates = identify.data?.candidates ?? [];
  const limitReached = Boolean(identify.error) && errorCode(identify.error) === "ai_limit_reached";
  const emptyForm = { nickname: "", scientificName: "" };

  function choose({ commonName, scientificName }: Candidate) {
    setForm({ nickname: commonName, scientificName });
  }

  function enterByHand() {
    if (photo) setForm(emptyForm);
    else router.replace({ pathname: "/plants/new", params: { gardenId } });
  }

  function openPlant({ id }: Plant) {
    // The upload continues on the screen of the plant, which also shows a failure.
    if (photo) addPhoto.mutate({ plantId: id, photo, asAvatar: true });
    router.replace({ pathname: "/plants/[plantId]", params: { plantId: id } });
  }

  return (
    // The key moves the page back to the top when the form opens.
    <FormScreen key={form ? "form" : "photo"}>
      <Stack.Screen options={{ title: t("addPlant") }} />
      {photo ? <LocalPhoto uri={photo.uri} label={t("yourPhoto")} /> : <Message text={t("fromPhotoHelp")} />}

      {form ? <PlantForm initial={{ garden: gardenId, ...form }} onSaved={openPlant} /> : null}

      {!form && identify.isPending ? (
        <>
          <ActivityIndicator color={colors.accent} />
          <Message text={t("identifying")} />
        </>
      ) : null}

      {!form && candidates.length > 0 ? (
        <CandidateList candidates={candidates} onChoose={choose} onNone={() => setForm(emptyForm)} />
      ) : null}

      {!form && !identify.isPending && candidates.length === 0 ? (
        <>
          <Message error={identify.error} text={identify.data ? t("noPlantFound") : undefined} />
          {photo && identify.error && !limitReached ? (
            <Button title={t("tryAgain")} onPress={() => identify.mutate(photo)} />
          ) : null}
          {limitReached ? null : <PickButtons main={!identify.error} onPick={(picked) => identify.mutate(picked)} />}
          <Button kind="plain" title={t("enterByHand")} onPress={enterByHand} />
        </>
      ) : null}
    </FormScreen>
  );
}
