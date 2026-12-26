import { ExtendedFloatingActionButton, Icon, Text } from "@expo/ui/jetpack-compose";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MaterialHost } from "@/components/MaterialHost";
import { useColors } from "@/theme";

type Props = { title: string; onPress: () => void };

/** The free space below the last row, so that the button does not cover it. */
export const ACTION_SPACE = 130;

/** The main action of a screen: the floating button of Material. */
export function MainAction({ title, onPress }: Props) {
  const colors = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.place, { bottom: bottom + 10 }]}>
      <MaterialHost matchContents>
        <ExtendedFloatingActionButton containerColor={colors.tint} onClick={onPress}>
          <ExtendedFloatingActionButton.Icon>
            {/* Material hides the text of this button from TalkBack, so the icon has the name. */}
            <Icon
              contentDescription={title}
              source={require("@expo/material-symbols/photo_camera.xml")}
              tint={colors.onTint}
            />
          </ExtendedFloatingActionButton.Icon>
          <ExtendedFloatingActionButton.Text>
            <Text color={colors.onTint}>{title}</Text>
          </ExtendedFloatingActionButton.Text>
        </ExtendedFloatingActionButton>
      </MaterialHost>
    </View>
  );
}

const styles = StyleSheet.create({ place: { position: "absolute", right: 16 } });
