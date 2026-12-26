import { ActivityIndicator, StyleSheet, View } from "react-native";

import { t } from "@/i18n";
import { useColors } from "@/theme";

import { Button } from "./Button";
import { Message } from "./Message";

type Props = { query: { error: unknown; isFetching: boolean; refetch: () => unknown } };

/** What to show while a query has no data: a spinner, or the error and a button to try again. */
export function QueryState({ query }: Props) {
  const colors = useColors();
  return (
    <View style={styles.box}>
      {query.error ? (
        <>
          <Message error={query.error} />
          <Button title={t("tryAgain")} busy={query.isFetching} onPress={() => query.refetch()} />
        </>
      ) : (
        <ActivityIndicator accessibilityLabel={t("loading")} color={colors.accent} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ box: { padding: 20, gap: 16 } });
