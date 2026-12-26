import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RecordModel } from "pocketbase";

import { avatarPhoto, type PlantPhoto } from "@/features/photos/avatar";
import type { Plant } from "@/features/plants/queries";
import { pb } from "@/lib/pocketbase";

export type GardenData = {
  name: string;
  latitude: number;
  longitude: number;
  placeName: string;
  timezone: string;
};
export type Garden = GardenData & { id: string };
export type GardenSummary = Garden & {
  plantCount: number;
  /** One photo of each of the first plants, 3 at most. */
  photos: PlantPhoto[];
};

const gardens = () => pb.collection<RecordModel & Garden>("gardens");

// Only what the cards of the gardens show: the number of plants, and the photo of some.
const PLANTS = "expand.plants_via_garden";
const PLANT_PHOTOS = `${PLANTS}.expand.plant_photos_via_plant`;
const FIELDS = [
  "*",
  ...["id", "avatar"].map((name) => `${PLANTS}.${name}`),
  ...["id", "image", "takenAt", "collectionId", "collectionName"].map((name) => `${PLANT_PHOTOS}.${name}`),
].join();

export function useGardens() {
  return useQuery({
    queryKey: ["gardens"],
    queryFn: async (): Promise<GardenSummary[]> => {
      const records = await gardens().getFullList({
        sort: "created",
        expand: "plants_via_garden.plant_photos_via_plant",
        fields: FIELDS,
      });
      return records.map(({ expand, ...garden }) => {
        const plants: Plant[] = expand?.plants_via_garden ?? [];
        const photos = plants.map(avatarPhoto).filter((photo) => photo !== null);
        return { ...garden, plantCount: plants.length, photos: photos.slice(0, 3) };
      });
    },
  });
}

export function useGarden(id: string) {
  return useQuery<Garden>({ queryKey: ["gardens", id], queryFn: () => gardens().getOne(id) });
}

export function useSaveGarden() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: GardenData & { id?: string }): Promise<Garden> =>
      id ? gardens().update(id, data) : gardens().create({ ...data, owner: pb.authStore.record?.id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["gardens"] }),
  });
}

export function useDeleteGarden() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => gardens().delete(id),
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: ["gardens", id] });
      return queryClient.invalidateQueries({ queryKey: ["gardens"], exact: true });
    },
  });
}
