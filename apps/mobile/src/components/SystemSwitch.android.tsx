import { Switch } from "@expo/ui/jetpack-compose";
import { semantics } from "@expo/ui/jetpack-compose/modifiers";

import { MaterialHost } from "./MaterialHost";
import type { SystemSwitchProps } from "./SystemSwitch";

export function SystemSwitch({ label, value, onChange }: SystemSwitchProps) {
  return (
    <MaterialHost matchContents>
      <Switch modifiers={[semantics({ contentDescription: label })]} onCheckedChange={onChange} value={value} />
    </MaterialHost>
  );
}
