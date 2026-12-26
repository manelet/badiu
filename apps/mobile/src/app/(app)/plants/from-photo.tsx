import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { Button } from "@/components/Button";
import { Message } from "@/components/Message";
import { PageTitle } from "@/components/PageTitle";
import { PhotoPage } from "@/components/PhotoPage";
import { CandidateList } from "@/features/identify/CandidateList";
import { type Candidate, useIdentify } from "@/features/identify/queries";
import { FLOWER_TIME, Waiting } from "@/features/identify/Waiting";
import { LocalPhoto } from "@/features/photos/PhotoImage";
import type { PickedPhoto } from "@/features/photos/pick";
import { PickButtons } from "@/features/photos/PickButtons";
import { NICKNAME_LENGTH, SCIENTIFIC_NAME_LENGTH, useSavePlant } from "@/features/plants/useSavePlant";
import { t } from "@/i18n";
import { errorCode } from "@/lib/errors";
import { touchSuccess } from "@/lib/haptics";

type Params = PickedPhoto & { gardenId: string };

/** From a photo to a saved plant: the wait, and one tap on the correct name. */
export default function PlantFromPhoto() {
  const params = useLocalSearchParams<Params>();
  if (!params.uri) return <Redirect href={{ pathname: "/plants/add", params }} />;
  // Another photo starts again from the beginning.
  return <Identify key={params.uri} {...params} />;
}

function Identify({ gardenId, uri, takenAt }: Params) {
  const router = useRouter();
  const photo = { uri, takenAt };
  const identify = useIdentify(photo);
  const candidates = identify.data?.candidates ?? [];
  const answered = candidates.length > 0;
  const flowersAreOpen = useDelay(answered);

  if (identify.isFetching || (answered && !flowersAreOpen)) return <Waiting answered={answered} uri={uri} />;

  const enterByHand = () => router.replace({ pathname: "/plants/new", params: { gardenId, ...photo } });
  const limitReached = Boolean(identify.error) && errorCode(identify.error) === "ai_limit_reached";
  return (
    <PhotoPage
      photo={<LocalPhoto label={t("yourPhoto")} style={StyleSheet.absoluteFill} uri={uri} />}
      photoHeight={330}
      rises
    >
      {answered ? (
        <Choose candidates={candidates} gardenId={gardenId} photo={photo} />
      ) : (
        <>
          <Message error={identify.error} text={identify.data ? t("noPlantFound") : undefined} />
          {identify.error && !limitReached ? <Button onPress={() => identify.refetch()} title={t("tryAgain")} /> : null}
          {limitReached ? null : <PickButtons main={!identify.error} onPick={(next) => router.setParams(next)} />}
        </>
      )}
      <Button kind="plain" onPress={enterByHand} title={t(answered ? "noneOfThese" : "enterByHand")} />
    </PhotoPage>
  );
}

function Choose({ candidates, gardenId, photo }: { candidates: Candidate[]; gardenId: string; photo: PickedPhoto }) {
  const router = useRouter();
  const save = useSavePlant();
  const [chosen, setChosen] = useState<Candidate>();

  function choose(candidate: Candidate) {
    setChosen(candidate);
    save.mutate(
      {
        garden: gardenId,
        nickname: candidate.commonName.slice(0, NICKNAME_LENGTH),
        scientificName: candidate.scientificName.slice(0, SCIENTIFIC_NAME_LENGTH),
        placement: "pot",
        potLitres: 0,
        sun: "full",
        rainExposed: true,
        plantedAt: "",
        notes: "",
        photo,
      },
      {
        onSuccess: ({ id }) => {
          touchSuccess();
          router.replace({ pathname: "/plants/[plantId]", params: { plantId: id, saved: "1" } });
        },
        onError: () => setChosen(undefined),
      },
    );
  }

  return (
    <>
      <PageTitle title={t("whichPlant")} />
      <Message error={save.error} />
      <CandidateList candidates={candidates} onChoose={choose} saving={chosen} />
    </>
  );
}

/** True a moment after `start`, so that the flowers can open. Immediately when the user wants less motion. */
function useDelay(start: boolean) {
  const still = useReducedMotion();
  const [startedDone] = useState(start);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!start) return;
    const timer = setTimeout(() => setDone(true), FLOWER_TIME);
    return () => clearTimeout(timer);
  }, [start]);
  return done || (start && (still || startedDone));
}
