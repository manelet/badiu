import { FLOWERS, flower, LEAVES, leaf, petal, seed, STAGE, STEMS, stem } from "../plantShape";

const scale = ([a, b]: number[]) => Math.hypot(a, b);
const visible = (matrix: number[]) => scale(matrix) > 0.01;

const leavesAt = (t: number) => LEAVES.filter((_leaf, i) => visible(leaf(i, t, 0))).length;
const flowersAt = (t: number) => FLOWERS.filter((_flower, i) => visible(flower(i, t, 0))).length;

test("only a seed at the start", () => {
  expect(seed(0.05).opacity).toBe(1);
  expect([leavesAt(0.05), flowersAt(0.05)]).toEqual([0, 0]);
  expect(STEMS.some((_stem, i) => stem(i, 0.05).opacity > 0)).toBe(false);
});

test("a sprout has leaves and no flowers", () => {
  expect(leavesAt(STAGE.sprout)).toBeGreaterThanOrEqual(2);
  expect(leavesAt(STAGE.sprout)).toBeLessThan(LEAVES.length);
  expect(flowersAt(STAGE.sprout)).toBe(0);
  expect(seed(STAGE.sprout).opacity).toBe(0);
});

test("a bud is a small flower that is still closed", () => {
  expect(flowersAt(STAGE.bud)).toBeGreaterThan(0);
  expect(scale(flower(0, STAGE.bud, 0))).toBeCloseTo(0.5);
});

test("the full plant has three open flowers in their places", () => {
  expect(leavesAt(STAGE.flowers)).toBe(LEAVES.length);
  FLOWERS.forEach(({ x, y }, i) => {
    expect(scale(flower(i, STAGE.flowers, 0))).toBeCloseTo(1);
    expect(flower(i, STAGE.flowers, 0).slice(4)).toEqual([x, y]);
  });
  // An open petal points to its own side: 72 degrees.
  expect(petal(0, 72, STAGE.flowers)[0]).toBeCloseTo(Math.cos((72 * Math.PI) / 180));
  expect(STEMS.every((_stem, i) => stem(i, STAGE.flowers).strokeDashoffset === 0)).toBe(true);
});
