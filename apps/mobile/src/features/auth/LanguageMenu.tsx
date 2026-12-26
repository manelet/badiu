import { MenuView } from "@expo/ui/community/menu";

import { chooseLocale, LANGUAGES, type Locale, locale } from "@/i18n";

import { LanguagePill } from "./LanguagePill";

/** The languages in a menu of the system, for a person who did not sign in yet. */
export function LanguageMenu() {
  return (
    <MenuView
      actions={LANGUAGES.map(({ value, label }) => ({
        id: value,
        title: label,
        state: value === locale ? ("on" as const) : ("off" as const),
      }))}
      onPressAction={({ nativeEvent }) => void chooseLocale(nativeEvent.event as Locale)}
    >
      <LanguagePill />
    </MenuView>
  );
}
