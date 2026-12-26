import { ActivityIndicator, Platform, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { Card } from "@/components/Card";
import { Icon } from "@/components/Icon";
import { Touch } from "@/components/Touch";
import { t } from "@/i18n";
import { useColors, weight } from "@/theme";

import type { Candidate } from "./queries";

type Props = {
  candidates: Candidate[];
  /** The candidate that the app saves now. The others wait. */
  saving?: Candidate;
  onChoose: (candidate: Candidate) => void;
};

export function CandidateList({ candidates, saving, onChoose }: Props) {
  return (
    <View style={styles.list}>
      {candidates.map((candidate, index) => (
        <CandidateCard
          candidate={candidate}
          isBest={index === 0}
          isDisabled={Boolean(saving)}
          isSaving={candidate === saving}
          key={candidate.scientificName}
          onPress={() => onChoose(candidate)}
        />
      ))}
    </View>
  );
}

type CardProps = {
  candidate: Candidate;
  isBest: boolean;
  isSaving: boolean;
  isDisabled: boolean;
  onPress: () => void;
};

function CandidateCard({ candidate, isBest, isSaving, isDisabled, onPress }: CardProps) {
  const colors = useColors();
  const { commonName, scientificName, reason } = candidate;
  const confidence = t(`confidence_${candidate.confidence}`);
  const onCircle = isBest ? colors.onAccent : colors.onTint;
  return (
    <Card style={styles.card}>
      <Touch
        accessibilityHint={reason}
        accessibilityLabel={`${commonName}, ${scientificName}, ${confidence}`}
        accessibilityState={{ busy: isSaving, disabled: isDisabled }}
        disabled={isDisabled}
        pale={false}
        onPress={onPress}
        style={styles.touch}
      >
        <View style={styles.texts}>
          <Text style={[styles.name, { color: colors.text }]}>{commonName}</Text>
          <Text style={[styles.scientific, { color: colors.muted }]}>{scientificName}</Text>
          <View style={styles.confidence}>
            <Leaves count={{ high: 3, medium: 2, low: 1 }[candidate.confidence]} />
            <Text style={[styles.confidenceText, { color: colors.accent }]}>{confidence}</Text>
          </View>
          <Text style={[styles.reason, { color: colors.text }]}>{reason}</Text>
        </View>
        <View style={[styles.circle, { backgroundColor: isBest ? colors.accent : colors.tint }]}>
          {isSaving ? <ActivityIndicator color={onCircle} /> : <Icon color={onCircle} name="add" size={21} />}
        </View>
      </Touch>
    </Card>
  );
}

function Leaves({ count }: { count: number }) {
  const colors = useColors();
  return [1, 2, 3].map((number) => (
    <Svg height={13} key={number} viewBox="0 0 12 14" width={11}>
      <Path d="M6 13.5C1 10.5.5 4.5 6 .5c5.5 4 5 10 0 13z" fill={number <= count ? colors.accent : colors.border} />
    </Svg>
  ));
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  card: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0 },
  touch: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 24,
    overflow: "hidden",
    paddingLeft: 18,
    paddingRight: 14,
    paddingTop: 14,
    paddingBottom: 15,
  },
  texts: { flex: 1 },
  name: { fontSize: 19, lineHeight: 24, fontWeight: weight.strong },
  scientific: { fontSize: 15, lineHeight: 20, fontStyle: "italic" },
  confidence: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 5 },
  confidenceText: { fontSize: 14, lineHeight: 18, fontWeight: "500", marginLeft: Platform.OS === "ios" ? 5 : 4 },
  reason: { fontSize: 15, lineHeight: 20, marginTop: 5 },
  circle: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
});
