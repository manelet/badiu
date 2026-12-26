import { useMutation, useMutationState, useQuery } from "@tanstack/react-query";
import { File } from "expo-file-system";
import type { RecordModel } from "pocketbase";

import { updatePlant, useRefreshPlants } from "@/features/plants/queries";
import { pb } from "@/lib/pocketbase";

import type { PlantPhoto } from "./avatar";
import type { PickedPhoto } from "./pick";

const photos = () => pb.collection<RecordModel & PlantPhoto>("plant_photos");

type Upload = { plantId: string; photo: PickedPhoto; asAvatar?: boolean };
const UPLOAD = ["photoUpload"];

/** Sends a photo. It continues when the user leaves the screen, and a failed upload stays available. */
export function useAddPhoto() {
  const refresh = useRefreshPlants();
  return useMutation({
    mutationKey: UPLOAD,
    gcTime: Infinity,
    mutationFn: async ({ plantId, photo, asAvatar }: Upload): Promise<PlantPhoto> => {
      const form = new FormData();
      form.append("plant", plantId);
      form.append("takenAt", photo.takenAt);
      form.append("image", new File(photo.uri) as unknown as Blob);
      const saved = await photos().create(form);
      // The photo is safe now. If this fails, the plant shows its newest photo, so there is no error to show.
      if (asAvatar) await updatePlant(plantId, { avatar: saved.id }).catch(() => {});
      return saved;
    },
    onSuccess: refresh,
  });
}

/** The last upload for a plant, from any screen. */
export function usePhotoUpload(plantId: string) {
  const uploads = useMutationState({
    filters: {
      mutationKey: UPLOAD,
      predicate: ({ state }) => (state.variables as Upload | undefined)?.plantId === plantId,
    },
    select: ({ state }) => state,
  });
  const last = uploads.at(-1);
  return {
    isPending: last?.status === "pending",
    error: last?.error,
    variables: last?.variables as Upload | undefined,
    /** The photo on the server, when it is there. */
    photoId: (last?.data as PlantPhoto | undefined)?.id,
  };
}

export function useDeletePhoto() {
  return useMutation({ mutationFn: (id: string) => photos().delete(id), onSuccess: useRefreshPlants() });
}

export function useSetAvatar() {
  return useMutation({
    mutationFn: ({ plantId, photoId }: { plantId: string; photoId: string }) =>
      updatePlant(plantId, { avatar: photoId }),
    onSuccess: useRefreshPlants(),
  });
}

const FILE_TOKEN_AGE = 90_000;
/** One size for all screens, so the photo of the list is ready when the plant opens. */
const SIZE = "800x0";

/**
 * The address of a private photo. A token is valid for 3 minutes, so the app gets a new one after 90 seconds.
 * The cache key does not contain the token, so a new token does not download the photo again.
 */
export function usePhotoSource(photo: PlantPhoto) {
  const token = useQuery({
    queryKey: ["fileToken"],
    queryFn: () => pb.files.getToken(),
    staleTime: FILE_TOKEN_AGE,
    refetchInterval: FILE_TOKEN_AGE,
    gcTime: 60_000,
  });
  if (!token.data) return undefined;
  return {
    uri: pb.files.getURL(photo, photo.image, { thumb: SIZE, token: token.data }),
    cacheKey: `${photo.id}-${SIZE}`,
  };
}
