import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { PickedPhoto } from "@/features/photos/pick";
import { useAddPhoto } from "@/features/photos/queries";

import { createPlant, type Plant, type PlantData, updatePlant, useFetchSpecies, useRefreshPlants } from "./queries";

/** The limits of the server. */
export const NICKNAME_LENGTH = 80;
export const SCIENTIFIC_NAME_LENGTH = 120;

type Save = PlantData & {
  /** Only for a plant that exists. */
  id?: string;
  /** Empty when the scientific name changes: the sheet of the old name must not stay when the new one fails. */
  species?: "";
  /** Becomes the main photo. */
  photo?: PickedPhoto;
};

/**
 * Saves a plant. Then it sends the photo and gets the species sheet, also when the user leaves the screen.
 * The plant is safe by then, so a failure of those two cannot lose it. The screen of the plant shows them.
 */
export function useSavePlant() {
  const queryClient = useQueryClient();
  const refresh = useRefreshPlants();
  const fetchSpecies = useFetchSpecies();
  const addPhoto = useAddPhoto();
  return useMutation({
    mutationFn: ({ id, photo: _photo, ...data }: Save): Promise<Plant> =>
      id ? updatePlant(id, data) : createPlant(data),
    onSuccess: (plant, { id, species, scientificName, photo }) => {
      if (scientificName && (!id || species === "")) fetchSpecies.mutate({ plantId: plant.id, scientificName });
      if (photo) addPhoto.mutate({ plantId: plant.id, photo, asAvatar: true });
      if (!id) queryClient.setQueryData(["plants", plant.id], plant);
      void refresh();
    },
  });
}
