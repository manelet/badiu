import { Pressable, StyleSheet, Text } from "react-native";

import { Button } from "@/components/Button";
import { t } from "@/i18n";
import { useColors } from "@/theme";

import type { Candidate } from "./queries";

type Props = { candidates: Candidate[]; onChoose: (candidate: Candidate) => void; onNone: () => void };

export function CandidateList({ candidates, onChoose, onNone }: Props) {
  const colors = useColors();
  return (
    <>
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
        {t("whichPlant")}
      </Text>
      {candidates.map((candidate) => {
        const { commonName, scientificName, reason } = candidate;
        const confidence = t(`confidence_${candidate.confidence}`);
        const label = `${commonName}, ${scientificName}, ${confidence}`;
        return (
          <Pressable
            key={scientificName}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={reason}
            testID={label}
            onPress={() => onChoose(candidate)}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <Text style={[styles.name, { color: colors.text }]}>{commonName}</Text>
            <Text style={[styles.detail, { color: colors.muted }]}>
              <Text style={styles.italic}>{scientificName}</Text> · {confidence}
            </Text>
            <Text style={[styles.reason, { color: colors.text }]}>{reason}</Text>
          </Pressable>
        );
      })}
      <Button kind="plain" title={t("noneOfThese")} onPress={onNone} />
    </>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 22, fontWeight: "700" },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 4 },
  name: { fontSize: 18, fontWeight: "600" },
  detail: { fontSize: 15 },
  italic: { fontStyle: "italic" },
  reason: { fontSize: 15, lineHeight: 21, marginTop: 4 },
});
