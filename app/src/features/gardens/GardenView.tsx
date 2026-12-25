import { useRouter } from "expo-router";

import { Button } from "@/components/Button";
import { Message } from "@/components/Message";
import { QueryState } from "@/components/QueryState";
import { Title } from "@/components/Title";
import { t } from "@/i18n";

import { useGarden } from "./queries";

/** One garden with its plants. The start screen shows it directly when the user has only one. */
export function GardenView({ gardenId }: { gardenId: string }) {
  const router = useRouter();
  const garden = useGarden(gardenId);
  if (!garden.data) return <QueryState query={garden} />;

  return (
    <>
      <Title title={garden.data.name} subtitle={garden.data.placeName} />
      <Message error={garden.error} />
      <Button
        kind="plain"
        title={t("editGarden")}
        onPress={() => router.push({ pathname: "/gardens/[gardenId]/edit", params: { gardenId } })}
      />
    </>
  );
}
