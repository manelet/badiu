import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import { CodedError } from "@/lib/errors";

/** `uri` is a JPEG on this phone. `takenAt` uses the format of the server. */
export type PickedPhoto = { uri: string; takenAt: string };

export class CameraDeniedError extends CodedError {
  constructor() {
    super("camera_denied");
  }
}

/** Makes a JPEG that is not larger than `longEdge` pixels. The new file has no location data. */
export async function reducePhoto(uri: string, options: { longEdge: number; quality: number; base64?: boolean }) {
  const { longEdge, quality, base64 } = options;
  const image = await ImageManipulator.manipulate(uri, { maxWidth: longEdge, maxHeight: longEdge }).renderAsync();
  return image.saveAsync({ format: SaveFormat.JPEG, compress: quality, base64 });
}

/** "2025:05:04 10:11:12" -> the date in the format of the server. Cameras do not save the time zone. */
function photoDate(exif: Record<string, unknown> | null | undefined) {
  const text = String(exif?.DateTimeOriginal ?? "");
  const date = new Date(text.replace(/^(\d+):(\d+):(\d+) /, "$1-$2-$3T"));
  return (Number.isNaN(date.getTime()) ? new Date() : date).toISOString().replace("T", " ");
}

/** Returns null when the user cancels. */
export async function pickPhoto(source: "camera" | "library"): Promise<PickedPhoto | null> {
  if (source === "camera" && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
    throw new CameraDeniedError();
  }
  const open = source === "camera" ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const { assets } = await open({ mediaTypes: ["images"], exif: true });
  if (!assets?.length) return null;
  const { uri } = await reducePhoto(assets[0].uri, { longEdge: 1600, quality: 0.8 });
  return { uri, takenAt: photoDate(assets[0].exif) };
}
