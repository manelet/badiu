import { useState } from "react";
import { Platform, StyleSheet, Switch, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Choice } from "@/components/Choice";
import { DateField } from "@/components/DateField";
import { Field, FieldGroup } from "@/components/Field";
import { Message } from "@/components/Message";
import type { PickedPhoto } from "@/features/photos/pick";
import { t } from "@/i18n";
import { useColors } from "@/theme";

import { formatNumber, PLACEMENTS, SUNS } from "./labels";
import type { Plant } from "./queries";
import { NICKNAME_LENGTH, SCIENTIFIC_NAME_LENGTH, useSavePlant } from "./useSavePlant";

type Props = {
  initial: Partial<Plant> & { garden: string };
  /** For a new plant that starts from a photo. */
  photo?: PickedPhoto;
  onSaved: (plant: Plant) => void;
};

/** "7,5" -> 7.5, "" -> 0 (not known), and null when it is not a number of litres. */
function parseLitres(text: string) {
  const value = text.trim().replace(",", ".");
  return /^\d*\.?\d*$/.test(value) ? Number(value) || 0 : null;
}

export function PlantForm({ initial, photo, onSaved }: Props) {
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

  function submit() {
    const potLitres = placement === "pot" ? parseLitres(litres) : 0;
    setInvalidLitres(potLitres === null);
    if (potLitres === null) return;

    const name = scientificName.trim();
    save.mutate(
      {
        ...(initial.id ? { id: initial.id } : {}),
        ...(initial.id && name !== initial.scientificName ? { species: "" as const } : {}),
        ...(photo ? { photo } : {}),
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
      { onSuccess: onSaved },
    );
  }

  return (
    <>
      <FieldGroup>
        <Field
          label={t("nickname")}
          maxLength={NICKNAME_LENGTH}
          onChangeText={setNickname}
          placeholder={t("nicknameExample")}
          value={nickname}
        />
        <Field
          autoCorrect={false}
          help={t("scientificNameHelp")}
          label={t("scientificName")}
          maxLength={SCIENTIFIC_NAME_LENGTH}
          onChangeText={setScientificName}
          placeholder="Citrus limon"
          value={scientificName}
        />
      </FieldGroup>
      <Card style={styles.card}>
        <Choice label={t("placement")} onChange={setPlacement} options={PLACEMENTS} value={placement} />
        <Choice label={t("sun")} onChange={setSun} options={SUNS} value={sun} />
        <View style={styles.line}>
          <Text style={[styles.text, { color: colors.text }]}>{t("rainExposed")}</Text>
          <Switch
            accessibilityLabel={t("rainExposed")}
            onValueChange={setRainExposed}
            thumbColor={Platform.OS === "android" ? (rainExposed ? colors.onAccent : colors.muted) : undefined}
            trackColor={{ true: colors.accent, false: Platform.OS === "android" ? colors.fill : undefined }}
            value={rainExposed}
          />
        </View>
      </Card>
      {placement === "pot" ? (
        <FieldGroup>
          <Field
            help={t("potLitresHelp")}
            keyboardType="decimal-pad"
            label={t("potLitres")}
            onChangeText={setLitres}
            value={litres}
          />
        </FieldGroup>
      ) : null}
      <Card style={styles.card}>
        <DateField label={t("plantedAt")} onChange={setPlantedAt} value={plantedAt} />
      </Card>
      <FieldGroup>
        <Field label={t("notes")} maxLength={2000} multiline onChangeText={setNotes} value={notes} />
      </FieldGroup>
      <Message error={invalidLitres ? t("potLitresInvalid") : save.error} />
      <Button busy={save.isPending} disabled={!nickname.trim()} onPress={submit} title={t("save")} />
    </>
  );
}

const styles = StyleSheet.create({
  card: { gap: 16 },
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 44 },
  text: { fontSize: 17, lineHeight: 22, flexShrink: 1 },
});
