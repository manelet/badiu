import { Stack, useLocalSearchParams, useRouter } from "expo-router";

import { FormScreen } from "@/components/FormScreen";
import { PlantForm } from "@/features/plants/PlantForm";
import { t } from "@/i18n";

export default function NewPlant() {
  const router = useRouter();
  const { gardenId } = useLocalSearchParams<{ gardenId: string }>();
  return (
    <FormScreen>
      <Stack.Screen options={{ title: t("addPlant") }} />
      <PlantForm
        initial={{ garden: gardenId }}
        onSaved={({ id }) => router.replace({ pathname: "/plants/[plantId]", params: { plantId: id } })}
      />
    </FormScreen>
  );
}
