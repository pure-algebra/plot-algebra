import {assert, it} from "vitest";
import * as Plot from "@observablehq/plot";

it("stackY(options) returns the expected values", () => {
  const y = [1, 2, -2, -1];
  const {
    channels: {
      y1: {value: Y1},
      y2: {value: Y2}
    }
  } = (Plot.barY(y, Plot.stackY({y})) as any).initialize();
  assert.deepStrictEqual(y, [1, 2, -2, -1]);
  assert.deepStrictEqual(Y1, Float64Array.of(0, 1, 0, -2));
  assert.deepStrictEqual(Y2, Float64Array.of(1, 3, -2, -3));
});

it("stacks reduced columns with a scale override", () => {
  const data = [
    {item: "Tea", units: 5},
    {item: "Coffee", units: 2},
    {item: "Tea", units: 3}
  ];
  const grouped = Plot.groupX({y: {reduce: "sum", scale: "y"}}, {x: "item", y: "units"});
  const plot = Plot.barY(data, grouped).plot();
  assert.deepEqual(plot.scale("y")?.domain, [0, 8]);
  assert.lengthOf(plot.querySelectorAll('[aria-label="bar"] rect'), 2);
  assert.include(plot.querySelector('[aria-label="y-axis label"]')?.textContent, "units");
});

it("stackY({order}) rejects an invalid order", () => {
  assert.throws(() => Plot.barY([], {y: 1, order: 42 as any}), /invalid order: 42$/);
});
