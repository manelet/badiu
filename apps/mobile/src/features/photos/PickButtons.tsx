import { useMutation } from "@tanstack/react-query";
import { Linking } from "react-native";

import { Button } from "@/components/Button";
import { Message } from "@/components/Message";
import { t } from "@/i18n";

import { CameraDeniedError, type PickedPhoto, pickPhoto } from "./pick";

/** Opens the camera or the photo library. `onPick` is not called when the user cancels. */
export function usePickPhoto(onPick: (photo: PickedPhoto) => void) {
  return useMutation({ mutationFn: pickPhoto, onSuccess: (photo) => photo && onPick(photo) });
}

/** Why there is no photo. When the camera is denied, only the settings of the phone can change it. */
export function PickError({ error }: { error: unknown }) {
  return (
    <>
      <Message error={error} />
      {error instanceof CameraDeniedError ? (
        <Button kind="plain" onPress={() => void Linking.openSettings()} title={t("openSettings")} />
      ) : null}
    </>
  );
}

type Props = {
  onPick: (photo: PickedPhoto) => void;
  /** False when the screen has a more important button. */
  main?: boolean;
};

export function PickButtons({ onPick, main = true }: Props) {
  const pick = usePickPhoto(onPick);
  return (
    <>
      <PickError error={pick.error} />
      <Button
        disabled={pick.isPending}
        icon="camera"
        kind={main ? "main" : "soft"}
        onPress={() => pick.mutate("camera")}
        title={t("takePhoto")}
      />
      <Button
        disabled={pick.isPending}
        icon="photos"
        kind="soft"
        onPress={() => pick.mutate("library")}
        title={t("choosePhoto")}
      />
    </>
  );
}
