import { useState } from "react";

import { Button } from "@/components/Button";
import { Field, FieldGroup } from "@/components/Field";
import { Message } from "@/components/Message";
import { t } from "@/i18n";

import { PlacePicker } from "./PlacePicker";
import { type Garden, useSaveGarden } from "./queries";

type Props = { garden?: Garden; onSaved: () => void };
type GardenPlace = Pick<Garden, "latitude" | "longitude" | "placeName" | "timezone">;

export function GardenForm({ garden, onSaved }: Props) {
  const [name, setName] = useState(garden?.name ?? "");
  const [place, setPlace] = useState<GardenPlace | undefined>(garden);
  const save = useSaveGarden();

  function submit() {
    if (!place) return;
    const { latitude, longitude, placeName, timezone } = place;
    save.mutate(
      { id: garden?.id, name: name.trim(), latitude, longitude, placeName, timezone },
      { onSuccess: onSaved },
    );
  }

  return (
    <>
      <FieldGroup>
        <Field
          label={t("gardenName")}
          maxLength={80}
          onChangeText={setName}
          placeholder={t("gardenNameExample")}
          value={name}
        />
      </FieldGroup>
      <PlacePicker
        onSelect={({ name: placeName, latitude, longitude, timezone }) =>
          setPlace({ placeName, latitude, longitude, timezone })
        }
        selected={place?.placeName}
      />
      <Message error={save.error} />
      <Button busy={save.isPending} disabled={!name.trim() || !place} onPress={submit} title={t("save")} />
    </>
  );
}
