import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Platform, StyleSheet, Text, View } from "react-native";

import { locale, t } from "@/i18n";
import { useColors } from "@/theme";

import { Button } from "./Button";

type Props = { label: string; value: string; onChange: (value: string) => void };

/** Noon in UTC is the same calendar day in Europe, Africa, and America. */
export function toServerDate(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} 12:00:00.000Z`;
}

export function fromServerDate(value: string) {
  return new Date(value.replace(" ", "T"));
}

export function formatDate(value: string) {
  return fromServerDate(value).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
}

/** A date from the past. The value uses the format of the server, and "" when there is none. */
export function DateField({ label, value, onChange }: Props) {
  const colors = useColors();
  const date = value ? fromServerDate(value) : new Date();
  const today = new Date();

  function open() {
    if (Platform.OS !== "android") return onChange(toServerDate(today));
    DateTimePickerAndroid.open({
      value: date,
      maximumDate: today,
      onChange: (event, picked) => event.type === "set" && picked && onChange(toServerDate(picked)),
    });
  }

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
      {value ? (
        <View style={styles.line}>
          {Platform.OS === "ios" ? (
            <DateTimePicker
              accessibilityLabel={label}
              accentColor={colors.accent}
              display="compact"
              maximumDate={today}
              mode="date"
              value={date}
              onChange={(_event, picked) => picked && onChange(toServerDate(picked))}
            />
          ) : (
            <Button kind="plain" title={formatDate(value)} onPress={open} />
          )}
          <Button kind="plain" title={t("removeDate")} onPress={() => onChange("")} />
        </View>
      ) : (
        <View style={styles.line}>
          <Button kind="plain" title={t("addDate")} onPress={open} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 15, fontWeight: "500" },
  line: { flexDirection: "row", alignItems: "center" },
});
