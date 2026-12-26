import { Host, type HostProps } from "@expo/ui/jetpack-compose";

import { useColors } from "@/theme";

/** The parent of each Compose control. It gives the colors of badiu, not those of the wallpaper. Android only. */
export function MaterialHost(props: HostProps) {
  const colors = useColors();
  const overrides = {
    primary: colors.accent,
    onPrimary: colors.onAccent,
    primaryContainer: colors.tint,
    onPrimaryContainer: colors.onTint,
    secondaryContainer: colors.tint,
    onSecondaryContainer: colors.onTint,
    tertiaryContainer: colors.tint,
    onTertiaryContainer: colors.onTint,
    onSurface: colors.text,
    onSurfaceVariant: colors.muted,
    outline: colors.muted,
    error: colors.danger,
  } as HostProps["colorOverrides"];
  return <Host colorOverrides={overrides} seedColor={colors.accent} {...props} />;
}
