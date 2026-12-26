import { useMutation } from "@tanstack/react-query";
import { Linking, StyleSheet, View } from "react-native";

import { Button } from "@/components/Button";
import { Message } from "@/components/Message";
import { t } from "@/i18n";

import { CameraDeniedError, type PickedPhoto, pickPhoto } from "./pick";

type Props = { onPick: (photo: PickedPhoto) => void; busy?: boolean; main?: boolean };

/** Set `main` when the photo is the main purpose of the screen. */
export function PickButtons({ onPick, busy = false, main = false }: Props) {
  const pick = useMutation({ mutationFn: pickPhoto, onSuccess: (photo) => photo && onPick(photo) });
  const disabled = busy || pick.isPending;
  return (
    <>
      <Message error={pick.error} />
      {pick.error instanceof CameraDeniedError ? (
        <Button kind="plain" title={t("openSettings")} onPress={() => void Linking.openSettings()} />
      ) : null}
      <View style={main ? styles.column : styles.line}>
        <Button kind={main ? "main" : "plain"} title={t("takePhoto")} disabled={disabled} onPress={() => pick.mutate("camera")} />
        <Button kind="plain" title={t("choosePhoto")} disabled={disabled} onPress={() => pick.mutate("library")} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  column: { gap: 8 },
  line: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-evenly" },
});
