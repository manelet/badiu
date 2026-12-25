import { Stack, useLocalSearchParams, useRouter } from "expo-router";

import { Button } from "@/components/Button";
import { confirmDelete } from "@/components/confirmDelete";
import { FormScreen } from "@/components/FormScreen";
import { Message } from "@/components/Message";
import { QueryState } from "@/components/QueryState";
import { PlantForm } from "@/features/plants/PlantForm";
import { type Plant, useDeletePlant, usePlant } from "@/features/plants/queries";
import { t } from "@/i18n";

export default function EditPlant() {
  const { plantId } = useLocalSearchParams<{ plantId: string }>();
  const plant = usePlant(plantId);
  return (
    <FormScreen>
      <Stack.Screen options={{ title: t("editPlant") }} />
      {plant.data ? <Editor plant={plant.data} /> : <QueryState query={plant} />}
    </FormScreen>
  );
}

function Editor({ plant }: { plant: Plant }) {
  const router = useRouter();
  const remove = useDeletePlant();

  function askToDelete() {
    confirmDelete(t("deletePlantTitle", { name: plant.nickname }), t("deletePlantWarning"), () =>
      // Leaves this screen and the screen of the plant, back to its garden.
      remove.mutate(plant.id, { onSuccess: () => router.dismiss(2) }),
    );
  }

  return (
    <>
      <PlantForm initial={plant} onSaved={() => router.back()} />
      <Message error={remove.error} />
      <Button kind="danger" title={t("deletePlant")} busy={remove.isPending} onPress={askToDelete} />
    </>
  );
}
