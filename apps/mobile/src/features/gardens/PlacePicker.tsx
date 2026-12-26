import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Card, CardTitle } from "@/components/Card";
import { Field, FieldGroup } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { Message } from "@/components/Message";
import { Touch } from "@/components/Touch";
import { locale, t } from "@/i18n";
import { useColors, weight } from "@/theme";

import { currentPlace, type Place, searchPlaces } from "./places";

type Props = { selected?: string; onSelect: (place: Place) => void };

/** Where a garden is: from the phone, or from a search by name. */
export function PlacePicker({ selected, onSelect }: Props) {
  const colors = useColors();
  const [text, setText] = useState("");
  const search = useMutation({ mutationFn: () => searchPlaces(text, locale) });
  const locate = useMutation({
    mutationFn: currentPlace,
    onSuccess: (place) => {
      if (place !== "denied") select(place);
    },
  });
  const canSearch = text.trim().length >= 2;

  function select(place: Place) {
    onSelect(place);
    setText("");
    search.reset();
  }

  return (
    <View style={styles.group}>
      <CardTitle>{t("place")}</CardTitle>
      {selected ? (
        <View style={styles.selected}>
          <Icon color={colors.accent} name="place" />
          <Text style={[styles.name, { color: colors.text }]}>{selected}</Text>
        </View>
      ) : null}
      <Message text={t("placeHelp")} />
      <Button
        busy={locate.isPending}
        icon="location"
        kind="soft"
        onPress={() => locate.mutate()}
        title={t("useMyLocation")}
      />
      <Message error={locate.data === "denied" ? t("locationDenied") : locate.error && t("locationFailed")} />
      <FieldGroup>
        <Field
          autoCorrect={false}
          label={t("searchPlace")}
          onChangeText={setText}
          onSubmitEditing={() => canSearch && search.mutate()}
          returnKeyType="search"
          value={text}
        />
      </FieldGroup>
      <Button
        busy={search.isPending}
        disabled={!canSearch}
        kind="soft"
        onPress={() => search.mutate()}
        title={t("search")}
      />
      <Message error={search.error} text={search.data?.length === 0 ? t("noPlaces") : undefined} />
      {search.data?.length ? (
        <Card style={styles.results}>
          {search.data.map((place, index) => (
            <Touch
              accessibilityLabel={[place.name, place.region].filter(Boolean).join(", ")}
              key={`${place.latitude},${place.longitude},${place.name}`}
              onPress={() => select(place)}
              style={[
                styles.result,
                index > 0 && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
              ]}
            >
              <Text style={[styles.name, { color: colors.text }]}>{place.name}</Text>
              {place.region ? <Text style={[styles.region, { color: colors.muted }]}>{place.region}</Text> : null}
            </Touch>
          ))}
        </Card>
      ) : null}
      <Text style={[styles.attribution, { color: colors.muted }]}>{t("placesAttribution")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 12 },
  selected: { flexDirection: "row", alignItems: "center", gap: 10 },
  results: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, overflow: "hidden" },
  result: { minHeight: 56, justifyContent: "center", paddingHorizontal: 18, paddingVertical: 9, overflow: "hidden" },
  name: { flexShrink: 1, fontSize: 17, lineHeight: 22, fontWeight: weight.strong },
  region: { fontSize: 15, lineHeight: 20 },
  attribution: { fontSize: 13, lineHeight: 18 },
});
