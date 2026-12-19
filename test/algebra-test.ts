import {assert, it} from "vitest";
import * as Plot from "../src/index.js";
import {options, render, type Axis, type Plan, type RenderOptions} from "../src/algebra.js";
import {PlotElement, PlotHost} from "../src/element.js";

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

it("keeps zero amounts selectable on the baseline without drawing a length", () => {
  const rows = [data[0], {...data[1], y: 0, title: "Coffee 0", row: "9"}];
  const vertical = render({x: products, y: change, marks: [{mark: "barY", name: "Price", data: rows}]});
  const horizontal = render({
    x: change,
    y: products,
    marks: [{mark: "barX", name: "Price", data: rows.map(({x, y, ...d}) => ({...d, x: y, y: x}))}]
  });
  for (const chart of [vertical, horizontal]) {
    assert.lengthOf(chart.querySelectorAll("[data-plot-key]"), 2);
    const target = chart.querySelector("line[data-plot-key=b]")!;
    assert.equal(target.getAttribute("data-plot-row"), "9");
    assert.equal(target.textContent, "Coffee 0");
    assert.equal(target.closest("[stroke]")?.getAttribute("stroke"), "transparent");
    const axis = chart === vertical ? "y" : "x";
    assert.equal(Number(target.getAttribute(axis + "1")), chart.scale(axis)!.apply!(0));
  }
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

it("composes compiled marks with native marks, scales and interactions", () => {
  const base = options({x: products, y: change, marks: [{mark: "barY", name: "Price", data}]});
  const chart = Plot.plot({
    ...base,
    height: 225,
    marks: [...base.marks, Plot.ruleY([0]), Plot.dot(data, Plot.pointerX({x: "x", y: "y"}))]
  });
  assert.equal(chart.getAttribute("height"), "225");
  assert.isNotNull(chart.querySelector("[aria-label=rule]"));
  assert.deepEqual(chart.scale("y")?.domain, [-1, 3]);
});

it("updates a live host, picks a source row across layers and releases each drawing", async () => {
  const name = "test-plot-algebra";
  customElements.define(name, PlotElement);
  const host = document.createElement(name) as PlotElement;
  const rows = data.map((d, i) => ({...d, row: String(1 - i)}));
  const plan: Plan = {
    x: products,
    y: change,
    marks: [
      {mark: "barY", name: "Price", data: rows},
      {mark: "dot", name: "Price", data: rows}
    ]
  };
  const events: string[] = [];
  host.addEventListener("input", (event) => {
    if (event.target === host.figure) events.push(host.figure!.value?.key ?? "clear");
  });
  host.addEventListener("plot:prepare", ({detail: {options, Plot, signal}}) => {
    options.marks.push(Plot.frame());
    signal.addEventListener("abort", () => events.push("release"));
  });
  host.addEventListener("plot:render", ({detail: {figure}}) => {
    if (figure.querySelector("[aria-label=frame]")) events.push("draw");
  });
  host.addEventListener("change", (event) => events.push(host.value + (event as CustomEvent).detail.row));
  host.dataset.plan = JSON.stringify(plan);
  document.body.append(host);
  await Promise.resolve();
  const figure = host.figure!;
  figure.value = rows[0];
  figure.dispatchEvent(new Event("input", {bubbles: true}));
  host.querySelector("circle[data-plot-key=b]")!.dispatchEvent(new MouseEvent("click", {bubbles: true}));
  host.dataset.selected = host.value;
  assert.lengthOf(host.querySelectorAll('[aria-current="true"]'), 2);
  assert.strictEqual(host.figure, figure);
  host.dataset.colors = "teal";
  host.plan = {...plan, title: "New title"};
  await Promise.resolve();
  assert.notStrictEqual(host.figure, figure);
  assert.equal(host.value, "");
  assert.equal(host.querySelector("h2")!.textContent, "New title");
  assert.equal(host.querySelector("rect[data-plot-key=b]")!.getAttribute("fill"), "teal");
  assert.lengthOf(host.querySelectorAll('[aria-current="true"]'), 2);
  host.dataset.selected = "a";
  assert.lengthOf(host.querySelectorAll("[data-plot-key=a][aria-current]"), 2);
  assert.isNull(host.querySelector("[data-plot-key=b][aria-current]"));
  delete host.dataset.selected;
  assert.isNull(host.querySelector("[aria-current]"));
  host.remove();
  assert.deepEqual(events, ["draw", "a", "b0", "clear", "release", "draw", "release"]);
});

it("builds a native transform inside the host's drawing lifetime", async () => {
  const released: number[] = [];
  class Counts extends PlotHost<string[]> {
    options(data: string[], {width, document}: RenderOptions, signal: AbortSignal) {
      signal.addEventListener("abort", () => released.push(data.length));
      return {width, document, marks: [Plot.barY(data, Plot.groupX({y: "count"}, {x: Plot.identity}))]};
    }
  }
  customElements.define("test-counts", Counts);
  const chart = new Counts();
  chart.plan = ["Tea", "Coffee", "Tea"];
  document.body.append(chart);
  await Promise.resolve();
  assert.deepEqual(chart.figure?.scale("y")?.domain, [0, 2]);
  chart.remove();
  assert.deepEqual(released, [3]);
});

it("keeps the declaration on an empty relation without inventing a sample", () => {
  const chart = render({x: {...products, domain: [], ticks: []}, y: change, marks: []});
  assert.include(chart.textContent, "No rows");
  assert.lengthOf(chart.querySelectorAll("[data-plot-key]"), 0);
});
