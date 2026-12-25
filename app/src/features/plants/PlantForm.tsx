import { useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Choice } from "@/components/Choice";
import { DateField } from "@/components/DateField";
import { Field } from "@/components/Field";
import { Message } from "@/components/Message";
import { t } from "@/i18n";
import { useColors } from "@/theme";

import { formatNumber } from "./labels";
import { type Plant, useFetchSpecies, useSavePlant } from "./queries";

type Props = { initial: Partial<Plant> & { garden: string }; onSaved: (plant: Plant) => void };

/** "7,5" -> 7.5, "" -> 0 (not known), and null when it is not a number of litres. */
function parseLitres(text: string) {
  const value = text.trim().replace(",", ".");
  return /^\d*\.?\d*$/.test(value) ? Number(value) || 0 : null;
}

export function PlantForm({ initial, onSaved }: Props) {
  const colors = useColors();
  const [nickname, setNickname] = useState(initial.nickname ?? "");
  const [scientificName, setScientificName] = useState(initial.scientificName ?? "");
  const [placement, setPlacement] = useState(initial.placement ?? "pot");
  const [litres, setLitres] = useState(initial.potLitres ? formatNumber(initial.potLitres) : "");
  const [sun, setSun] = useState(initial.sun ?? "full");
  const [rainExposed, setRainExposed] = useState(initial.rainExposed ?? true);
  const [plantedAt, setPlantedAt] = useState(initial.plantedAt ?? "");
  const [notes, setNotes] = useState(initial.notes ?? "");
  const [invalidLitres, setInvalidLitres] = useState(false);
  const save = useSavePlant();
  const fetchSpecies = useFetchSpecies();

  function submit() {
    const potLitres = placement === "pot" ? parseLitres(litres) : 0;
    setInvalidLitres(potLitres === null);
    if (potLitres === null) return;

    const name = scientificName.trim();
    const newSpecies = !initial.id || name !== initial.scientificName;
    save.mutate(
      {
        ...(initial.id ? { id: initial.id } : {}),
        // The sheet of the old name must not stay when the new one fails.
        ...(initial.id && newSpecies ? { species: "" } : {}),
        garden: initial.garden,
        nickname: nickname.trim(),
        scientificName: name,
        placement,
        potLitres,
        sun,
        rainExposed,
        plantedAt,
        notes: notes.trim(),
      },
      {
        onSuccess: (plant) => {
          // The plant is safe now, so a failure of the AI cannot lose it.
          if (name && newSpecies) fetchSpecies.mutate({ plantId: plant.id, scientificName: name });
          onSaved(plant);
        },
      },
    );
  }

  return (
    <>
      <Field
        label={t("nickname")}
        placeholder={t("nicknameExample")}
        value={nickname}
        onChangeText={setNickname}
        maxLength={80}
      />
      <Field
        label={t("scientificName")}
        help={t("scientificNameHelp")}
        placeholder="Citrus limon"
        value={scientificName}
        onChangeText={setScientificName}
        autoCorrect={false}
        maxLength={120}
      />
      <Choice
        label={t("placement")}
        value={placement}
        onChange={setPlacement}
        options={[
          { value: "pot", label: t("placement_pot") },
          { value: "ground", label: t("placement_ground") },
        ]}
      />
      {placement === "pot" ? (
        <Field
          label={t("potLitres")}
          help={t("potLitresHelp")}
          value={litres}
          onChangeText={setLitres}
          keyboardType="decimal-pad"
        />
      ) : null}
      <Choice
        label={t("sun")}
        value={sun}
        onChange={setSun}
        options={[
          { value: "full", label: t("sun_full") },
          { value: "partial", label: t("sun_partial") },
          { value: "shade", label: t("sun_shade") },
        ]}
      />
      <View style={styles.line}>
        <Text style={[styles.text, { color: colors.text }]}>{t("rainExposed")}</Text>
        <Switch
          accessibilityLabel={t("rainExposed")}
          value={rainExposed}
          onValueChange={setRainExposed}
          trackColor={{ true: colors.accent }}
        />
      </View>
      <DateField label={t("plantedAt")} value={plantedAt} onChange={setPlantedAt} />
      <Field label={t("notes")} value={notes} onChangeText={setNotes} multiline maxLength={2000} />
      <Message error={invalidLitres ? t("potLitresInvalid") : save.error} />
      <Button title={t("save")} busy={save.isPending} disabled={!nickname.trim()} onPress={submit} />
    </>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  text: { fontSize: 17, flexShrink: 1 },
});
