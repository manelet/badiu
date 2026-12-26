import { StyleSheet, Text, View } from "react-native";

import { t } from "@/i18n";
import { useColors, useLargeText } from "@/theme";

import { formatMonths } from "./months";

type Season = { label: string; months: number[]; color: string };

const YEAR = Array.from({ length: 12 }, (_, index) => index + 1);

/** The twelve months in one line, with a mark at the current one, and a line for each season of the plant. */
export function YearStrip({ seasons }: { seasons: Season[] }) {
  const colors = useColors();
  const large = useLargeText();
  const current = new Date().getMonth() + 1;
  const names = t("months").split(",");
  return (
    <View style={styles.strip}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.row}>
        {large ? null : <View style={styles.label} />}
        <View style={styles.months}>
          {YEAR.map((month) => {
            const isNow = month === current;
            return (
              <View key={month} style={[styles.month, isNow && { backgroundColor: colors.accent }]}>
                <Text
                  maxFontSizeMultiplier={1.2}
                  style={[styles.letter, { color: isNow ? colors.onAccent : colors.muted }]}
                >
                  {names[month - 1][0].toUpperCase()}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
      {seasons.map(({ label, months, color }) => {
        const period = formatMonths(months);
        return (
          <View
            accessible
            accessibilityLabel={`${label}: ${period}`}
            key={label}
            style={large ? styles.column : styles.row}
          >
            <View style={large ? styles.line : styles.label}>
              <Text style={[styles.name, { color: colors.text }]}>{label}</Text>
              <Text style={[styles.period, { color: colors.muted }]}>{period}</Text>
            </View>
            <View style={[styles.months, styles.bar, { backgroundColor: colors.fill }]}>
              {YEAR.map((month) => (
                <View key={month} style={[styles.part, months.includes(month) && { backgroundColor: color }]} />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { gap: 9, marginTop: 9 },
  row: { flexDirection: "row", alignItems: "center" },
  column: { gap: 6 },
  line: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 10 },
  label: { width: 108, paddingRight: 6 },
  name: { fontSize: 15, lineHeight: 19 },
  period: { fontSize: 13, lineHeight: 17 },
  months: { flexGrow: 1, flexShrink: 1, flexDirection: "row" },
  month: { flex: 1, borderRadius: 9, alignItems: "center" },
  // Months that touch cover the fine line that Android leaves between two views.
  part: { flex: 1, marginRight: -StyleSheet.hairlineWidth },
  letter: { fontSize: 12, lineHeight: 18, fontWeight: "500" },
  bar: { height: 12, borderRadius: 6, overflow: "hidden", flexBasis: "auto" },
});
