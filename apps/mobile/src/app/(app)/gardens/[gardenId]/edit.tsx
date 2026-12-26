import { Stack, useLocalSearchParams, useRouter } from "expo-router";

import { Button } from "@/components/Button";
import { confirmDelete } from "@/components/confirmDelete";
import { FormScreen } from "@/components/FormScreen";
import { Message } from "@/components/Message";
import { QueryState } from "@/components/QueryState";
import { GardenForm } from "@/features/gardens/GardenForm";
import { type Garden, useDeleteGarden, useGarden } from "@/features/gardens/queries";
import { t } from "@/i18n";

export default function EditGarden() {
  const { gardenId } = useLocalSearchParams<{ gardenId: string }>();
  const garden = useGarden(gardenId);
  return (
    <FormScreen>
      <Stack.Screen options={{ title: t("editGarden") }} />
      {garden.data ? <Editor garden={garden.data} /> : <QueryState query={garden} />}
    </FormScreen>
  );
}

function Editor({ garden }: { garden: Garden }) {
  const router = useRouter();
  const remove = useDeleteGarden();

  function askToDelete() {
    confirmDelete(t("deleteGardenTitle", { name: garden.name }), t("deleteGardenWarning"), () =>
      remove.mutate(garden.id, { onSuccess: () => router.dismissTo("/") }),
    );
  }

  return (
    <>
      <GardenForm garden={garden} onSaved={() => router.back()} />
      <Message error={remove.error} />
      <Button kind="danger" title={t("deleteGarden")} busy={remove.isPending} onPress={askToDelete} />
    </>
  );
}
