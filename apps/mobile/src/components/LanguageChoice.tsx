import { chooseLocale, LANGUAGES, locale, t } from "@/i18n";

import { Choice } from "./Choice";

export function LanguageChoice() {
  return <Choice label={t("language")} options={LANGUAGES} value={locale} onChange={chooseLocale} />;
}
