import { DatePickerDialog } from "@expo/ui/jetpack-compose";
import { useState } from "react";

import { t } from "@/i18n";
import { formatDate, toServerDate } from "@/lib/dates";

import { Button } from "./Button";
import type { DateInputProps } from "./DateInput";
import { MaterialHost } from "./MaterialHost";

/** Shows a date from the past, and opens the calendar of the system. */
export function DateInput({ value, onChange }: DateInputProps) {
  const [open, setOpen] = useState(false);

  function choose(date: Date | null) {
    setOpen(false);
    // The calendar gives the start of the day in UTC.
    if (date) onChange(new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  }

  return (
    <>
      <Button kind="plain" onPress={() => setOpen(true)} title={formatDate(toServerDate(value))} />
      {open ? (
        <MaterialHost>
          <DatePickerDialog
            confirmButtonLabel={t("save")}
            dismissButtonLabel={t("cancel")}
            initialDate={toServerDate(value).replace(" ", "T")}
            onDateSelected={choose}
            onDismissRequest={() => setOpen(false)}
            selectableDates={{ end: new Date() }}
          />
        </MaterialHost>
      ) : null}
    </>
  );
}
