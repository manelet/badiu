import { Stack, useLocalSearchParams } from "expo-router";

import { Page } from "@/components/Page";
import { GardenView } from "@/features/gardens/GardenView";
import { queryClient } from "@/lib/queryClient";

export default function GardenScreen() {
  const { gardenId } = useLocalSearchParams<{ gardenId: string }>();
  return (
    <Page header onRefresh={() => queryClient.refetchQueries({ type: "active" })}>
      <Stack.Screen options={{ title: "" }} />
      <GardenView gardenId={gardenId} />
    </Page>
  );
}
