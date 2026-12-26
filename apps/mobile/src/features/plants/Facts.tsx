import { StyleSheet, Text, View } from "react-native";

import { Icon, type IconName } from "@/components/Icon";
import { useColors, useLargeText, weight } from "@/theme";

export type Fact = { icon: IconName; label: string; value: string };

/** Short facts with a symbol, in two columns. With large text, in one. */
export function Facts({ facts }: { facts: Fact[] }) {
  const colors = useColors();
  const oneColumn = useLargeText();
  return (
    <View style={styles.grid}>
      {facts.map(({ icon, label, value }) => (
        <View
          accessibilityLabel={`${label}: ${value}`}
          accessible
          key={label}
          style={[styles.fact, { backgroundColor: colors.card, minWidth: oneColumn ? "100%" : "45%" }]}
        >
          <Icon color={colors.accent} name={icon} />
          <View style={styles.texts}>
            <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
            <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Facts that need more words, one in each line. */
export function FactRows({ rows }: { rows: { label: string; value: string }[] }) {
  const colors = useColors();
  return rows.map(({ label, value }, index) => (
    <View
      accessibilityLabel={`${label}: ${value}`}
      accessible
      key={label}
      style={[styles.row, index > 0 && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }]}
    >
      <Text style={[styles.rowLabel, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.rowValue, { color: colors.text }]}>{value}</Text>
    </View>
  ));
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  fact: {
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 66,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderRadius: 20,
    paddingVertical: 12,
    paddingLeft: 14,
    paddingRight: 12,
  },
  texts: { flex: 1 },
  label: { fontSize: 14, lineHeight: 18 },
  value: { fontSize: 16, lineHeight: 20, fontWeight: weight.strong },
  row: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 20, paddingVertical: 10 },
  rowLabel: { fontSize: 16, lineHeight: 23 },
  rowValue: { fontSize: 16, lineHeight: 23, fontWeight: "500", flexShrink: 1, marginLeft: "auto", textAlign: "right" },
});
