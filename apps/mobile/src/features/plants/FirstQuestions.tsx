import { StyleSheet, View } from "react-native";

import { Card } from "@/components/Card";
import { Choice } from "@/components/Choice";
import { Message } from "@/components/Message";
import { t } from "@/i18n";

import { PLACEMENTS, SUNS } from "./labels";
import { type Plant, useAnswer } from "./queries";

/** What the photo cannot tell. A new plant has the usual values, and each answer saves itself. */
export function FirstQuestions({ plant }: { plant: Plant }) {
  const place = useAnswer(plant.id);
  const sun = useAnswer(plant.id);
  return (
    <Card style={styles.card}>
      <Choice
        label={t("placement")}
        onChange={(placement) =>
          // A plant in the ground has no pot.
          place.mutate(placement === "ground" ? { placement, potLitres: 0 } : { placement })
        }
        options={PLACEMENTS}
        value={(place.isPending && place.variables.placement) || plant.placement}
      />
      <Message error={place.error} />
      <View style={styles.space} />
      <Choice
        label={t("sun")}
        onChange={(value) => sun.mutate({ sun: value })}
        options={SUNS}
        value={(sun.isPending && sun.variables.sun) || plant.sun}
      />
      <Message error={sun.error} />
    </Card>
  );
}

const styles = StyleSheet.create({ card: { gap: 5 }, space: { height: 6 } });
