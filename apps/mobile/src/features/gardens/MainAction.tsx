import { Stack } from "expo-router";

type Props = { title: string; onPress: () => void };

/** The free space below the last row, so that the button does not cover it. */
export const ACTION_SPACE = 24;

/** The main action of a screen: a prominent button in the bottom bar of the system. */
export function MainAction({ title, onPress }: Props) {
  return (
    <Stack.Toolbar placement="bottom">
      <Stack.Toolbar.Spacer />
      <Stack.Toolbar.Button accessibilityLabel={title} icon="camera" onPress={onPress} variant="prominent">
        {title}
      </Stack.Toolbar.Button>
      <Stack.Toolbar.Spacer />
    </Stack.Toolbar>
  );
}
