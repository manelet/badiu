import { t } from "@/i18n";

/** Species sheets use northern months. In the southern hemisphere, the same season is 6 months later. */
export function seasonMonths(months: number[], latitude: number) {
  return latitude < 0 ? months.map((month) => ((month + 5) % 12) + 1) : months;
}

/** [11, 12, 1, 5] -> "nov. – gen., maig". A period can continue after December. */
export function formatMonths(months: number[]) {
  const names = t("months").split(",");
  const has = (month: number) => months.includes(((month + 11) % 12) + 1);
  if (new Set(months).size === 12) return t("allYear");

  const starts = names.map((_name, index) => index + 1).filter((month) => has(month) && !has(month - 1));
  const periods = starts.map((start) => {
    let end = start;
    while (has(end + 1)) end++;
    const [first, last] = [names[start - 1], names[(end - 1) % 12]];
    return { start, wraps: end > 12, text: start === end ? first : `${first} – ${last}` };
  });
  return periods
    .sort((a, b) => Number(b.wraps) - Number(a.wraps) || a.start - b.start)
    .map((period) => period.text)
    .join(", ");
}
