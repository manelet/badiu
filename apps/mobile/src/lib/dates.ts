import { locale } from "@/i18n";

/** Noon in UTC is the same calendar day in Europe, Africa, and America. */
export function toServerDate(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} 12:00:00.000Z`;
}

export function fromServerDate(value: string) {
  return new Date(value.replace(" ", "T"));
}

export function formatDate(value: string) {
  return fromServerDate(value).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
}
