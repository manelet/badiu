import { useMutation, useMutationState, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RecordModel } from "pocketbase";

import type { PlantPhoto } from "@/features/photos/avatar";
import type { Locale } from "@/i18n";
import { pb } from "@/lib/pocketbase";

export type SpeciesTexts = { commonName: string; description: string; careNotes: string; soil: string };
export type Profile = {
  family: string;
  texts: Record<Locale, SpeciesTexts>;
  waterNeed: "low" | "moderate" | "high";
  droughtTolerant: boolean;
  sunNeed: "full" | "partial" | "shade";
  minTempC: number;
  maxTempC: number;
  maxHeightCm: number;
  lifecycle: "annual" | "biennial" | "perennial";
  evergreen: boolean;
  edible: boolean;
  /** null: not known. */
  toxicToPets: boolean | null;
  /** Months from 1 to 12 in the northern hemisphere. */
  sowingMonths: number[];
  floweringMonths: number[];
  harvestMonths: number[];
};
export type Species = { id: string; key: string; scientificName: string; profile: Profile };

export type PlantData = {
  garden: string;
  nickname: string;
  scientificName: string;
  placement: "ground" | "pot";
  /** 0: not known, or the plant is in the ground. */
  potLitres: number;
  sun: "full" | "partial" | "shade";
  rainExposed: boolean;
  plantedAt: string;
  notes: string;
};
export type Plant = PlantData & {
  id: string;
  species: string;
  avatar: string;
  expand?: { species?: Species; plant_photos_via_plant?: PlantPhoto[] };
};

const plants = () => pb.collection<RecordModel & Plant>("plants");
// The photos come with the plant, so a list can show the newest one when there is no avatar.
const EXPAND = "species,plant_photos_via_plant";

export function createPlant(data: PlantData): Promise<Plant> {
  return plants().create(data);
}

let lastUpdate: Promise<unknown> = Promise.resolve();

/**
 * Changes a plant after all earlier changes are complete. PocketBase saves the complete record,
 * so two changes at the same time (for example, the species sheet and the avatar) can remove each other.
 */
export function updatePlant(id: string, changes: Partial<Plant>): Promise<Plant> {
  const update = lastUpdate.then(() => plants().update(id, changes));
  lastUpdate = update.catch(() => {});
  return update;
}

export function usePlants(gardenId: string) {
  return useQuery<Plant[]>({
    queryKey: ["plants", { gardenId }],
    queryFn: () =>
      plants().getFullList({
        filter: pb.filter("garden = {:gardenId}", { gardenId }),
        sort: "nickname",
        expand: EXPAND,
      }),
  });
}

export function usePlant(id: string) {
  return useQuery<Plant>({ queryKey: ["plants", id], queryFn: () => plants().getOne(id, { expand: EXPAND }) });
}

/** The lists show plants, and the start screen shows their number. */
export function useRefreshPlants() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["plants"] }),
      queryClient.invalidateQueries({ queryKey: ["gardens"] }),
    ]);
}

/** One answer about a plant. It shows immediately, and goes back when the server does not save it. */
export function useAnswer(id: string) {
  const queryClient = useQueryClient();
  const refresh = useRefreshPlants();
  return useMutation({
    mutationFn: (changes: Partial<PlantData>) => updatePlant(id, changes),
    onSuccess: (_plant, changes) => {
      queryClient.setQueryData<Plant>(["plants", id], (plant) => plant && { ...plant, ...changes });
      void refresh();
    },
  });
}

export function useDeletePlant() {
  const queryClient = useQueryClient();
  const refresh = useRefreshPlants();
  return useMutation({
    mutationFn: (id: string) => plants().delete(id),
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: ["plants", id] });
      return refresh();
    },
  });
}

type SpeciesRequest = { plantId: string; scientificName: string };
const SPECIES_REQUEST = ["speciesRequest"];

/** Gets the sheet of a species and links it to the plant. It continues when the user leaves the screen. */
export function useFetchSpecies() {
  const refresh = useRefreshPlants();
  return useMutation({
    mutationKey: SPECIES_REQUEST,
    mutationFn: async ({ plantId, scientificName }: SpeciesRequest) => {
      const species = await pb.send<Species>("/api/badiu/species", { method: "POST", body: { scientificName } });
      await updatePlant(plantId, { species: species.id });
    },
    onSuccess: refresh,
  });
}

/** The state of the last species request for a plant, from any screen. */
export function useSpeciesRequest(plantId: string) {
  const requests = useMutationState({
    filters: {
      mutationKey: SPECIES_REQUEST,
      predicate: ({ state }) => (state.variables as SpeciesRequest | undefined)?.plantId === plantId,
    },
    select: ({ state }) => ({ isPending: state.status === "pending", error: state.error }),
  });
  return requests.at(-1) ?? { isPending: false, error: null };
}
