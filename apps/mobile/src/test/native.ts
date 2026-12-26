import { screen } from "expo-router/testing-library";

type Item = {
  title?: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  state?: string;
  disabled?: boolean;
  hidden?: boolean;
  menu?: { items: Item[] };
  items?: Item[];
};

const all = (test: (props: Record<string, any>) => boolean) => screen.container.queryAll((node) => test(node.props));

// Jest does not draw the controls of the system. These functions find them in the values that the app gives to them:
// the items of the bar, the options of a menu, and the parts of a segmented control.

function barItems(): Item[] {
  const flat = (items: Item[] = []): Item[] =>
    items.filter((item) => !item.hidden).flatMap((item) => [item, ...flat(item.menu?.items), ...flat(item.items)]);
  return all((props) => props.headerRightBarButtonItems || props.headerLeftBarButtonItems).flatMap(({ props }) => [
    ...flat(props.headerLeftBarButtonItems),
    ...flat(props.headerRightBarButtonItems),
  ]);
}

function segments() {
  return all((props) => props.onSelectionChange).map((control) => {
    const options = control
      .queryAll((node) => typeof node.props.text === "string")
      .map(({ props }) => ({
        text: props.text as string,
        value: props.modifiers.find((modifier: { $type: string }) => modifier.$type === "tag").tag,
      }));
    return { label: control.props.testID as string, options, props: control.props };
  });
}

/** The action of the native control with this name, or undefined when the screen does not have it. */
export function nativeAction(name: string | RegExp): (() => void) | undefined {
  const isIt = (text?: string) => (typeof name === "string" ? text === name : !!text && name.test(text));

  const item = barItems().find(
    (one) => one.onPress && !one.disabled && (isIt(one.accessibilityLabel) || isIt(one.title)),
  );
  if (item) return item.onPress;

  const [button] = all((props) => props.onSelected && (isIt(props.accessibilityLabel) || isIt(props.title)));
  if (button) return () => button.props.onSelected({ nativeEvent: {} });

  const [option] = all((props) => props.onButtonPress && isIt(props.label));
  if (option) return () => option.props.onButtonPress({ nativeEvent: {} });

  const [toggle] = all((props) => props.onIsOnChange && isIt(props.label));
  if (toggle) return () => toggle.props.onIsOnChange({ nativeEvent: { isOn: !toggle.props.isOn } });

  for (const { options, props } of segments()) {
    const segment = options.find(({ text }) => isIt(text));
    if (segment) return () => props.onSelectionChange({ nativeEvent: { selection: segment.value } });
  }
}

/** The names of the actions in the bars and the menus of the screen. */
export function nativeNames() {
  const names = barItems().map((item) => item.title || item.accessibilityLabel);
  const options = all((props) => props.onButtonPress || props.onSelected).map(
    ({ props }) => props.label || props.title || props.accessibilityLabel,
  );
  return [...names, ...options].filter(Boolean);
}

/** The chosen option of a segmented control. */
export function chosen(label: string) {
  const control = segments().find((one) => one.label === label);
  return control?.options.find(({ value }) => value === control.props.selection)?.text;
}

/** The title in the bar of the screen on top. */
export function barTitle() {
  return all((props) => props.title !== undefined && props.largeTitle !== undefined).at(-1)?.props.title;
}
