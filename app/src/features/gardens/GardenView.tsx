import { useRouter } from "expo-router";

import { Button } from "@/components/Button";
import { Message } from "@/components/Message";
import { QueryState } from "@/components/QueryState";
import { Row } from "@/components/Row";
import { Title } from "@/components/Title";
import { avatarPhoto } from "@/features/photos/avatar";
import { Thumbnail } from "@/features/photos/PhotoImage";
import { plantSubtitle } from "@/features/plants/labels";
import { usePlants } from "@/features/plants/queries";
import { t } from "@/i18n";

import { useGarden } from "./queries";

/** One garden with its plants. The start screen shows it directly when the user has only one. */
export function GardenView({ gardenId }: { gardenId: string }) {
  const router = useRouter();
  const garden = useGarden(gardenId);
  const plants = usePlants(gardenId);
  if (!garden.data) return <QueryState query={garden} />;

  return (
    <>
      <Title title={garden.data.name} subtitle={garden.data.placeName} />
      {!plants.data ? <QueryState query={plants} /> : null}
      {plants.data?.length === 0 ? <Message text={t("noPlants")} /> : null}
      {plants.data?.map((plant) => (
        <Row
          key={plant.id}
          title={plant.nickname}
          subtitle={plantSubtitle(plant)}
          image={<Thumbnail photo={avatarPhoto(plant)} />}
          onPress={() => router.push({ pathname: "/plants/[plantId]", params: { plantId: plant.id } })}
        />
      ))}
      <Button
        title={t("addPlant")}
        onPress={() => router.push({ pathname: "/plants/from-photo", params: { gardenId } })}
      />
      <Button
        kind="plain"
        title={t("editGarden")}
        onPress={() => router.push({ pathname: "/gardens/[gardenId]/edit", params: { gardenId } })}
      />
    </>
  );
}
