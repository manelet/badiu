import { StyleSheet, Text } from "react-native";

import { Button } from "@/components/Button";
import { OptionList } from "@/components/OptionList";
import { Sheet } from "@/components/Sheet";
import { signOut } from "@/features/auth/api";
import { chooseLocale, LANGUAGES, locale, t } from "@/i18n";
import { useColors } from "@/theme";

/** The sheet of the account button: the language and the sign-out. */
export default function Settings() {
  return (
    <Sheet title={t("settings")}>
      <Languages />
      <Button kind="danger" onPress={signOut} title={t("signOut")} />
    </Sheet>
  );
}

function Languages() {
  const { muted } = useColors();
  return (
    <>
      <Text style={[styles.label, { color: muted }]}>{t("language")}</Text>
      <OptionList label={t("language")} onChange={chooseLocale} options={LANGUAGES} value={locale} />
    </>
  );
}

const styles = StyleSheet.create({ label: { fontSize: 15, lineHeight: 20, fontWeight: "500" } });
