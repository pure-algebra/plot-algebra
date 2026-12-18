import {assert, it} from "vitest";
import {render, type Axis} from "../src/algebra.js";

const products: Axis = {
  scale: "band",
  label: "Product",
  domain: [0, 1],
  ticks: [
    {at: 0, label: "Tea"},
    {at: 1, label: "Coffee"}
  ]
};
const change: Axis = {
  scale: "linear",
  label: "Change",
  domain: [-1, 3],
  ticks: [
    {at: -1, label: "−⅓"},
    {at: 0, label: "0"},
    {at: 3, label: "1"}
  ]
};
const data = [
  {x: 0, y: 3, key: "a", title: "Tea <1>", text: "Tea"},
  {x: 1, y: -1, key: "b", title: "Coffee −⅓", text: "Coffee"}
];

it("draws positive and negative lengths from one baseline, preserving labels and keys", () => {
  const figure = render(
    {title: "Price <change>", x: products, y: change, marks: [{mark: "barY", name: "red", data}]},
    {colors: ["teal"]}
  );
  const [up, down] = Array.from(figure.querySelectorAll("rect"));
  assert.equal(figure.querySelector("h2")?.textContent, "Price <change>");
  assert.equal(up.getAttribute("fill"), "teal");
  assert.equal(Number(up.getAttribute("y")) + Number(up.getAttribute("height")), Number(down.getAttribute("y")));
  assert.equal(up.querySelector("title")?.textContent, "Tea <1>");
  assert.equal(down.getAttribute("aria-label"), "b");
  assert.include(figure.textContent, "−⅓");
});

it("keeps a path intact when its samples have different titles", () => {
  const figure = render({
    x: products,
    y: change,
    marks: [
      {mark: "areaY", name: "Price", data},
      {mark: "line", name: "Price", data}
    ]
  });
  assert.lengthOf(figure.querySelectorAll("g[aria-label=line] path"), 1);
  assert.lengthOf(figure.querySelectorAll("g[aria-label=area] path"), 1);
  assert.lengthOf(figure.querySelectorAll("circle[aria-label=b]"), 2);
});

it("overlays targets on horizontal bars without stacking samples", () => {
  const rows = data.map(({x, y, ...row}) => ({...row, x: y, y: x}));
  const figure = render({
    x: change,
    y: products,
    marks: [
      {mark: "barX", name: "Actual", data: rows},
      {mark: "tickX", name: "Target", data: rows},
      {mark: "text", name: "Target", data: rows}
    ]
  });
  const bar = figure.querySelector("rect[aria-label=b]")!;
  const tick = figure.querySelector("line[aria-label=b]")!;
  assert.equal(bar.getAttribute("x"), tick.getAttribute("x1"));
  assert.include(figure.querySelector("text[aria-label=b]")!.textContent, "Coffee");
  assert.lengthOf(figure.querySelectorAll("rect[aria-label]"), 2);
});
