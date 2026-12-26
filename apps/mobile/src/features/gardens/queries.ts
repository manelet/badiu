import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RecordModel } from "pocketbase";

import { pb } from "@/lib/pocketbase";

export type GardenData = {
  name: string;
  latitude: number;
  longitude: number;
  placeName: string;
  timezone: string;
};
export type Garden = GardenData & { id: string };

const gardens = () => pb.collection<RecordModel & Garden>("gardens");

export function useGardens() {
  return useQuery({
    queryKey: ["gardens"],
    queryFn: async () => {
      const records = await gardens().getFullList({
        sort: "created",
        expand: "plants_via_garden",
        fields: "*,expand.plants_via_garden.id",
      });
      return records.map((garden) => ({ ...garden, plantCount: garden.expand?.plants_via_garden?.length ?? 0 }));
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
