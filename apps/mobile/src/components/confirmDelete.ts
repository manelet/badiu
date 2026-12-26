import { Alert } from "react-native";

import { t } from "@/i18n";

export function confirmDelete(title: string, warning: string, onConfirm: () => void) {
  Alert.alert(
    title,
    warning,
    [
      { text: t("cancel"), style: "cancel" },
      { text: t("delete"), style: "destructive", onPress: onConfirm },
    ],
    // Android: "Back" and a touch next to the dialog close it.
    { cancelable: true },
  );
}
