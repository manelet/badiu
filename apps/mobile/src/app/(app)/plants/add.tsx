import { useLocalSearchParams, useRouter } from "expo-router";

import { Button } from "@/components/Button";
import { Message } from "@/components/Message";
import { Sheet } from "@/components/Sheet";
import { PickButtons } from "@/features/photos/PickButtons";
import { t } from "@/i18n";

/** The three ways to add a plant, in a sheet above the garden. */
export default function AddPlant() {
  const router = useRouter();
  const { gardenId } = useLocalSearchParams<{ gardenId: string }>();
  return (
    <Sheet title={t("addPlant")}>
      <Message text={t("fromPhotoHelp")} />
      <PickButtons
        onPick={(photo) => router.replace({ pathname: "/plants/from-photo", params: { gardenId, ...photo } })}
      />
      <Button
        kind="plain"
        onPress={() => router.replace({ pathname: "/plants/new", params: { gardenId } })}
        title={t("enterByHand")}
      />
    </Sheet>
  );
}
