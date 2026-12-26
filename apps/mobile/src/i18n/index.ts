import { getLocales } from "expo-localization";
import { I18n } from "i18n-js";

import { ca, type Translations } from "./ca";
import { es } from "./es";

export type Locale = "ca" | "es";
export type TextKey = keyof Translations;

export function pickLocale(languages: (string | null)[]): Locale {
  return languages.find((language): language is Locale => language === "ca" || language === "es") ?? "ca";
}

export const locale = pickLocale(getLocales().map((phone) => phone.languageCode));

const i18n = new I18n({ ca, es }, { locale, defaultLocale: "ca" });

export function t(key: TextKey, params?: Record<string, string | number>): string {
  return i18n.t(key, params);
}

export function isTextKey(key: string): key is TextKey {
  return key in ca;
}
