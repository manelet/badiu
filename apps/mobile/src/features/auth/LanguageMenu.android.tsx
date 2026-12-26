import {
  Box,
  DropdownMenuGroup,
  DropdownMenuPopup,
  Icon,
  RNHostView,
  SelectableDropdownMenuItem,
  Text,
} from "@expo/ui/jetpack-compose";
import { useState } from "react";

import { MaterialHost } from "@/components/MaterialHost";
import { chooseLocale, LANGUAGES, locale } from "@/i18n";

import { LanguagePill } from "./LanguagePill";

/** The languages in a menu of the system, for a person who did not sign in yet. */
export function LanguageMenu() {
  const [open, setOpen] = useState(false);
  return (
    <MaterialHost matchContents>
      <Box>
        <RNHostView matchContents>
          <LanguagePill onPress={() => setOpen(true)} />
        </RNHostView>
        <DropdownMenuPopup expanded={open} onDismissRequest={() => setOpen(false)}>
          <DropdownMenuGroup shapes={{ index: 0, count: 1 }}>
            {LANGUAGES.map(({ value, label }, index) => (
              <SelectableDropdownMenuItem
                key={value}
                onClick={() => {
                  setOpen(false);
                  void chooseLocale(value);
                }}
                selected={value === locale}
                shapes={{ index, count: LANGUAGES.length }}
              >
                <SelectableDropdownMenuItem.Text>
                  <Text>{label}</Text>
                </SelectableDropdownMenuItem.Text>
                <SelectableDropdownMenuItem.SelectedLeadingIcon>
                  <Icon size={20} source={require("@expo/material-symbols/check.xml")} />
                </SelectableDropdownMenuItem.SelectedLeadingIcon>
              </SelectableDropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuPopup>
      </Box>
    </MaterialHost>
  );
}
