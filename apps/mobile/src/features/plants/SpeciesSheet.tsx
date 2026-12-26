import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Card, CardTitle } from "@/components/Card";
import { Icon } from "@/components/Icon";
import { locale, t } from "@/i18n";
import { useColors } from "@/theme";

import { FactRows, Facts } from "./Facts";
import { formatNumber } from "./labels";
import { seasonMonths } from "./months";
import type { Species } from "./queries";
import { YearStrip } from "./YearStrip";

type Props = { species: Species; latitude: number };

const PETS = { true: "petsToxic", false: "petsNotToxic", null: "petsUnknown" } as const;

function height(centimetres: number) {
  return centimetres >= 100 ? `${formatNumber(Math.round(centimetres / 10) / 10)} m` : `${centimetres} cm`;
}

/** What the AI knows about the species. The facts that a person needs each week are first. */
export function SpeciesSheet({ species: { profile, scientificName }, latitude }: Props) {
  const colors = useColors();
  const text = profile.texts[locale];
  const seasons = [
    { label: t("sowing"), months: profile.sowingMonths, color: colors.sowing },
    { label: t("flowering"), months: profile.floweringMonths, color: colors.flowering },
    { label: t("harvest"), months: profile.harvestMonths, color: colors.harvest },
  ]
    .filter(({ months }) => months.length > 0)
    .map((season) => ({ ...season, months: seasonMonths(season.months, latitude) }));

  return (
    <>
      <Facts
        facts={[
          {
            icon: "water",
            label: t("water"),
            value: t(`water_${profile.waterNeed}`) + (profile.droughtTolerant ? `, ${t("droughtTolerant")}` : ""),
          },
          { icon: "sun", label: t("light"), value: t(`sun_${profile.sunNeed}`) },
          {
            icon: "temperature",
            label: t("temperature"),
            value: t("temperatureRange", { min: profile.minTempC, max: profile.maxTempC }),
          },
          { icon: "height", label: t("height"), value: t("heightUpTo", { height: height(profile.maxHeightCm) }) },
        ]}
      />
      {seasons.length ? (
        <Card>
          <CardTitle>{t("year")}</CardTitle>
          <YearStrip seasons={seasons} />
        </Card>
      ) : null}
      <Card style={styles.texts}>
        <CardTitle>{t("care")}</CardTitle>
        <Paragraph>{text.careNotes}</Paragraph>
        <View style={styles.space} />
        <CardTitle>{t("soil")}</CardTitle>
        <Paragraph>{text.soil}</Paragraph>
      </Card>
      <Card style={styles.rows}>
        <FactRows
          rows={[
            {
              label: t("lifecycle"),
              value: t(`lifecycle_${profile.lifecycle}`) + (profile.evergreen ? `, ${t("evergreen")}` : ""),
            },
            { label: t("pets"), value: t(PETS[`${profile.toxicToPets}`]) },
          ]}
        />
      </Card>
      <Card style={styles.texts}>
        <CardTitle>{text.commonName}</CardTitle>
        <Text style={[styles.scientific, { color: colors.muted }]}>
          <Text style={styles.italic}>{scientificName}</Text> · {profile.family}
        </Text>
        <Paragraph>{text.description}</Paragraph>
      </Card>
      <View style={styles.source}>
        <Icon color={colors.muted} name="sparkle" size={19} />
        <Text style={[styles.sourceText, { color: colors.muted }]}>{t("sheetSource")}</Text>
      </View>
    </>
  );
}

function Paragraph({ children }: { children: ReactNode }) {
  return <Text style={[styles.paragraph, { color: useColors().text }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  texts: { gap: 5 },
  space: { height: 4 },
  paragraph: { fontSize: 16, lineHeight: 23 },
  rows: { paddingTop: 6, paddingBottom: 8 },
  scientific: { fontSize: 15, lineHeight: 20 },
  italic: { fontStyle: "italic" },
  source: { flexDirection: "row", gap: 9, paddingHorizontal: 4 },
  sourceText: { flex: 1, fontSize: 14, lineHeight: 19 },
});
