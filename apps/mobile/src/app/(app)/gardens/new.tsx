import { Stack, useRouter } from "expo-router";

import { FormScreen } from "@/components/FormScreen";
import { GardenForm } from "@/features/gardens/GardenForm";
import { t } from "@/i18n";

export default function NewGarden() {
  const router = useRouter();
  return (
    <FormScreen>
      <Stack.Screen options={{ title: t("newGarden") }} />
      <GardenForm onSaved={() => router.dismissTo("/")} />
    </FormScreen>
  );
}
