import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Button } from "@/components/Button";
import { confirmDelete } from "@/components/confirmDelete";
import { Message } from "@/components/Message";
import type { Plant } from "@/features/plants/queries";
import { t } from "@/i18n";
import { useColors } from "@/theme";

import { avatarPhoto, plantPhotos } from "./avatar";
import { PhotoImage, Thumbnail } from "./PhotoImage";
import { PickButtons } from "./PickButtons";
import { useAddPhoto, useDeletePhoto, usePhotoUpload, useSetAvatar } from "./queries";

/** The photos of a plant, with the avatar first in view. */
export function PhotoStrip({ plant }: { plant: Plant }) {
  const colors = useColors();
  const [selected, setSelected] = useState("");
  const add = useAddPhoto();
  const upload = usePhotoUpload(plant.id);
  const remove = useDeletePhoto();
  const setAvatar = useSetAvatar();

  const photos = plantPhotos(plant);
  const avatar = avatarPhoto(plant);
  const shown = photos.find((photo) => photo.id === selected) ?? avatar;

  function send(variables: Parameters<typeof add.mutate>[0]) {
    add.mutate(variables, { onSuccess: (photo) => setSelected(photo.id) });
  }

  return (
    <View style={styles.strip}>
      {shown ? <PhotoImage photo={shown} label={t("photoOf", { name: plant.nickname })} /> : null}
      {photos.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnails}>
          {photos.map((photo, index) => {
            const label = t("photoNumber", { number: index + 1, total: photos.length });
            const isShown = photo.id === shown?.id;
            return (
              <Pressable
                key={photo.id}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: isShown }}
                testID={label}
                onPress={() => setSelected(photo.id)}
                style={[styles.thumbnail, { borderColor: isShown ? colors.accent : "transparent" }]}
              >
                <Thumbnail photo={photo} size={64} />
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
      {upload.isPending ? <Message text={t("sendingPhoto")} /> : null}
      {upload.error && upload.variables ? (
        <>
          <Message error={upload.error} />
          <Button title={t("sendPhotoAgain")} onPress={() => send(upload.variables!)} />
        </>
      ) : null}
      <PickButtons busy={upload.isPending} onPick={(photo) => send({ plantId: plant.id, photo })} />
      <Message error={setAvatar.error ?? remove.error} />
      {shown && shown.id !== avatar?.id ? (
        <Button
          kind="plain"
          title={t("useAsAvatar")}
          busy={setAvatar.isPending}
          onPress={() => setAvatar.mutate({ plantId: plant.id, photoId: shown.id })}
        />
      ) : null}
      {shown ? (
        <Button
          kind="danger"
          title={t("deletePhoto")}
          busy={remove.isPending}
          onPress={() =>
            confirmDelete(t("deletePhotoTitle"), t("deletePhotoWarning"), () => remove.mutate(shown.id))
          }
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { gap: 10 },
  thumbnails: { gap: 6 },
  thumbnail: { borderWidth: 2, borderRadius: 13, padding: 2 },
});
