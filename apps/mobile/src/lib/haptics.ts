import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

// A phone without a motor rejects these calls. The touch is an addition, so an error must not reach the user.
const ignore = () => {};

/** Something important is complete, for example a new plant. */
export function touchSuccess() {
  if (Platform.OS === "android") Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm).catch(ignore);
  else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
}

/** The user chose another option. The controls of Android do this themselves. */
export function touchSelection() {
  if (Platform.OS === "ios") Haptics.selectionAsync().catch(ignore);
}
