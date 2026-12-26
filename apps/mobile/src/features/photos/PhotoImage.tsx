import { Image } from "expo-image";
import type { ImageStyle, StyleProp } from "react-native";

import { useColors } from "@/theme";

import type { PlantPhoto } from "./avatar";
import { usePhotoSource } from "./queries";

type Props = {
  photo: PlantPhoto;
  /** Without a label, the photo only decorates. */
  label?: string;
  /** The same photo on this phone, to show it until the one of the server is here. */
  local?: string;
  style?: StyleProp<ImageStyle>;
};

/** A photo of the server. It needs a token, because photos are private. */
export function PhotoImage({ photo, label, local, style }: Props) {
  const colors = useColors();
  return (
    <Image
      accessibilityLabel={label}
      accessible={Boolean(label)}
      contentFit="cover"
      placeholder={local ? { uri: local } : undefined}
      placeholderContentFit="cover"
      source={usePhotoSource(photo)}
      style={[{ backgroundColor: colors.fill }, style]}
      transition={local ? 0 : 200}
    />
  );
}

/** A photo that is still only on this phone. */
export function LocalPhoto({ uri, label, style }: { uri: string; label: string; style?: StyleProp<ImageStyle> }) {
  return <Image accessibilityLabel={label} accessible contentFit="cover" source={{ uri }} style={style} />;
}
