import { DatePicker, Host } from "@expo/ui/swift-ui";
import { datePickerStyle, environment, labelsHidden, tint } from "@expo/ui/swift-ui/modifiers";

import { locale } from "@/i18n";
import { useColors } from "@/theme";

export type DateInputProps = { label: string; value: Date; onChange: (date: Date) => void };

/** Shows a date from the past, and opens the calendar of the system. */
export function DateInput({ label, value, onChange }: DateInputProps) {
  const colors = useColors();
  return (
    <Host matchContents>
      <DatePicker
        displayedComponents={["date"]}
        modifiers={[datePickerStyle("compact"), labelsHidden(), tint(colors.accent), environment("locale", locale)]}
        onDateChange={onChange}
        range={{ end: new Date() }}
        selection={value}
        testID={label}
        title={label}
      />
    </Host>
  );
}
