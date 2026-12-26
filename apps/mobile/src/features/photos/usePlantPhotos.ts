import { useState } from "react";

import { confirmDelete } from "@/components/confirmDelete";
import type { Plant } from "@/features/plants/queries";
import { t } from "@/i18n";

import { avatarPhoto, type PlantPhoto, plantPhotos } from "./avatar";
import { usePickPhoto } from "./PickButtons";
import { useAddPhoto, useDeletePhoto, usePhotoUpload, useSetAvatar } from "./queries";

/** A photo of the server, or one that is still only on this phone. */
export type PagerItem = { key: string; photo?: PlantPhoto; local?: string };

const UPLOAD = "upload";

/** The photos of a plant with the avatar first, the one that is in view, and what the user can do with them. */
export function usePlantPhotos(plant: Plant) {
  const [selected, setSelected] = useState("");
  const add = useAddPhoto();
  const upload = usePhotoUpload(plant.id);
  const remove = useDeletePhoto();
  const setAvatar = useSetAvatar();

  const avatar = avatarPhoto(plant);
  const photos = plantPhotos(plant).filter(({ id }) => id !== avatar?.id);
  const items: PagerItem[] = [...(avatar ? [avatar, ...photos] : [])].map((photo) => ({
    key: photo.id,
    photo,
    local: photo.id === upload.photoId ? upload.variables?.photo.uri : undefined,
  }));
  const waits = upload.variables && !items.some(({ key }) => key === upload.photoId);
  if (waits) items.unshift({ key: UPLOAD, local: upload.variables!.photo.uri });

  const found = items.findIndex(({ key }) => key === (selected === UPLOAD && !waits ? upload.photoId : selected));
  const index = Math.max(0, found);
  const shown = items[index]?.photo;

  function send(variables: Parameters<typeof add.mutate>[0]) {
    setSelected(UPLOAD);
    add.mutate(variables);
  }

  const pick = usePickPhoto((photo) => send({ plantId: plant.id, photo }));

  return {
    items,
    index,
    select: (next: number) => setSelected(items[next]?.key ?? ""),
    pick,
    upload,
    sendAgain: () => upload.variables && send(upload.variables),
    error: setAvatar.error ?? remove.error,
    /** Undefined when the photo in view is already the main one. */
    makeAvatar:
      shown && shown.id !== avatar?.id
        ? () => setAvatar.mutate({ plantId: plant.id, photoId: shown.id }, { onSuccess: () => setSelected(shown.id) })
        : undefined,
    /** Undefined when there is no photo. */
    askToDelete: shown
      ? () => confirmDelete(t("deletePhotoTitle"), t("deletePhotoWarning"), () => remove.mutate(shown.id))
      : undefined,
  };
}
