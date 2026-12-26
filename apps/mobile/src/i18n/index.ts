import { reloadAppAsync } from "expo";
import { getLocales } from "expo-localization";
import * as SecureStore from "expo-secure-store";
import { I18n } from "i18n-js";

import { ca, type Translations } from "./ca";
import { en } from "./en";
import { es } from "./es";

const texts = { ca, es, en };
export type Locale = keyof typeof texts;
export type TextKey = keyof Translations;

/** Each language in its own words, so a user can find it in an app that they cannot read. */
export const LANGUAGES: { value: Locale; label: string }[] = [
  { value: "ca", label: "Català" },
  { value: "es", label: "Castellano" },
  { value: "en", label: "English" },
];

const LANGUAGE_KEY = "language";

const isLocale = (language: string | null): language is Locale => LANGUAGES.some(({ value }) => value === language);

/** The first of these languages that the app has. English is for all other users. */
export function pickLocale(languages: (string | null)[]): Locale {
  return languages.find(isLocale) ?? "en";
}

function chosenLanguage() {
  try {
    return SecureStore.getItem(LANGUAGE_KEY);
  } catch {
    return null; // The phone can fail to read its keychain. Then its own language is the best guess.
  }
}

export const locale = pickLocale([chosenLanguage(), ...getLocales().map((phone) => phone.languageCode)]);

/** Saves the language and starts the app again, so that no screen keeps the old one. */
export async function chooseLocale(language: Locale) {
  if (language === locale) return;
  await SecureStore.setItemAsync(LANGUAGE_KEY, language);
  await reloadAppAsync();
}

const i18n = new I18n(texts, { locale, defaultLocale: "en" });

export function t(key: TextKey, params?: Record<string, string | number>): string {
  return i18n.t(key, params);
}

export function isTextKey(key: string): key is TextKey {
  return key in ca;
}
