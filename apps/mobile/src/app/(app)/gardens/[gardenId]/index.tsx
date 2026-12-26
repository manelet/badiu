import { useLocalSearchParams } from "expo-router";

import { GardenView } from "@/features/gardens/GardenView";

export default function GardenScreen() {
  const { gardenId } = useLocalSearchParams<{ gardenId: string }>();
  return <GardenView gardenId={gardenId} />;
}
