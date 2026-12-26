import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet } from "react-native";

import { FormScreen } from "@/components/FormScreen";
import { LocalPhoto } from "@/features/photos/PhotoImage";
import type { PickedPhoto } from "@/features/photos/pick";
import { PlantForm } from "@/features/plants/PlantForm";
import { t } from "@/i18n";
import { touchSuccess } from "@/lib/haptics";

/** A new plant by hand. With a photo when the user comes from one that gave no correct name. */
export default function NewPlant() {
  const router = useRouter();
  const { gardenId, uri, takenAt = "" } = useLocalSearchParams<{ gardenId: string } & Partial<PickedPhoto>>();
  return (
    <FormScreen>
      <Stack.Screen options={{ title: t("addPlant") }} />
      {uri ? <LocalPhoto label={t("yourPhoto")} style={styles.photo} uri={uri} /> : null}
      <PlantForm
        initial={{ garden: gardenId }}
        onSaved={({ id }) => {
          touchSuccess();
          router.replace({ pathname: "/plants/[plantId]", params: { plantId: id } });
        }}
        photo={uri ? { uri, takenAt } : undefined}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({ photo: { height: 200, borderRadius: 24 } });
