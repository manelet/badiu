import { StyleSheet, View } from "react-native";

import { t } from "@/i18n";
import { fromServerDate, toServerDate } from "@/lib/dates";

import { Button } from "./Button";
import { CardTitle } from "./Card";
import { DateInput } from "./DateInput";

type Props = { label: string; value: string; onChange: (value: string) => void };

/** A date from the past. The value uses the format of the server, and "" when there is none. */
export function DateField({ label, value, onChange }: Props) {
  return (
    <View>
      <CardTitle>{label}</CardTitle>
      <View style={styles.line}>
        {value ? (
          <>
            <DateInput label={label} onChange={(date) => onChange(toServerDate(date))} value={fromServerDate(value)} />
            <View style={styles.remove}>
              <Button kind="plain" onPress={() => onChange("")} title={t("removeDate")} />
            </View>
          </>
        ) : (
          <View style={styles.add}>
            <Button icon="add" kind="plain" onPress={() => onChange(toServerDate(new Date()))} title={t("addDate")} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" },
  // The space inside a plain button is not visible, so its text goes to the edge.
  add: { marginLeft: -20 },
  remove: { marginRight: -20 },
});
