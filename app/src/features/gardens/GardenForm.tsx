import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { Message } from "@/components/Message";
import { Row } from "@/components/Row";
import { locale, t } from "@/i18n";
import { useColors } from "@/theme";

import { currentPlace, type Place, searchPlaces } from "./places";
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
      <Field
        label={t("gardenName")}
        placeholder={t("gardenNameExample")}
        value={name}
        onChangeText={setName}
        maxLength={80}
      />
      <PlacePicker
        selected={place?.placeName}
        onSelect={({ name: placeName, latitude, longitude, timezone }) =>
          setPlace({ placeName, latitude, longitude, timezone })
        }
      />
      <Message error={save.error} />
      <Button title={t("save")} busy={save.isPending} disabled={!name.trim() || !place} onPress={submit} />
    </>
  );
}

function PlacePicker({ selected, onSelect }: { selected?: string; onSelect: (place: Place) => void }) {
  const colors = useColors();
  const [text, setText] = useState("");
  const [denied, setDenied] = useState(false);
  const search = useMutation({ mutationFn: () => searchPlaces(text, locale) });
  const locate = useMutation({
    mutationFn: currentPlace,
    onSuccess: (place) => {
      setDenied(place === "denied");
      if (place !== "denied") select(place);
    },
  });

  function select(place: Place) {
    onSelect(place);
    setText("");
    search.reset();
  }

  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: colors.muted }]}>{t("place")}</Text>
      {selected ? <Text style={[styles.selected, { color: colors.text }]}>📍 {selected}</Text> : null}
      <Text style={[styles.help, { color: colors.muted }]}>{t("placeHelp")}</Text>
      <Button kind="plain" title={t("useMyLocation")} busy={locate.isPending} onPress={() => locate.mutate()} />
      <Message error={denied ? t("locationDenied") : locate.error && t("locationFailed")} />
      <Field
        label={t("searchPlace")}
        value={text}
        onChangeText={setText}
        onSubmitEditing={() => search.mutate()}
        returnKeyType="search"
        autoCorrect={false}
      />
      <Button
        kind="plain"
        title={t("search")}
        busy={search.isPending}
        disabled={text.trim().length < 2}
        onPress={() => search.mutate()}
      />
      <Message error={search.error} text={search.data?.length === 0 ? t("noPlaces") : undefined} />
      {search.data?.map((place) => (
        <Row
          key={`${place.latitude},${place.longitude},${place.name}`}
          title={place.name}
          subtitle={place.region}
          label={[place.name, place.region].filter(Boolean).join(", ")}
          onPress={() => select(place)}
        />
      ))}
      <Text style={[styles.attribution, { color: colors.muted }]}>{t("placesAttribution")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 12 },
  label: { fontSize: 15, fontWeight: "500" },
  selected: { fontSize: 20, fontWeight: "600" },
  help: { fontSize: 14 },
  attribution: { fontSize: 13 },
});
