import { render } from "@testing-library/react-native";
import type { TestInstance } from "test-renderer";

import { PlantDrawing } from "../PlantDrawing";
import { flower, FLOWERS, seed, STAGE } from "../plantShape";

/** The places of all groups that the system draws. */
function places(node: TestInstance): string[] {
  const own = node.type === "RNSVGGroup" ? [JSON.stringify(node.props.matrix)] : [];
  return [...own, ...node.children.flatMap((child) => (typeof child === "string" ? [] : places(child)))];
}

it("draws each part in its place from the first frame", async () => {
  const { root } = await render(<PlantDrawing size={100} stage={STAGE.flowers} />);
  const all = places(root!);
  for (const index of FLOWERS.keys()) {
    expect(all).toContain(JSON.stringify(flower(index, STAGE.flowers, 0)));
  }
  expect(all).toContain(JSON.stringify(seed(STAGE.flowers).matrix));
});
