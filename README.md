# Observable Plot

[<img src="./docs/public/plot.svg" width="320" alt="The Observable Plot logo, spelling out the letters P-L-O-T in pastel shapes.">](https://observablehq.github.io/plot/)

[**Observable Plot**](https://observablehq.github.io/plot/) is a free, [open-source](./LICENSE), JavaScript library for visualizing tabular data, focused on accelerating exploratory data analysis. It has a concise, memorable, yet expressive API, featuring [scales](https://observablehq.github.io/plot/features/scales) and [layered marks](https://observablehq.github.io/plot/features/marks) in the *grammar of graphics* style.

<a href="https://observablehq.observablehq.cloud/oss-analytics/@observablehq/plot">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://observablehq.observablehq.cloud/oss-analytics/@observablehq/plot/downloads-dark.svg">
    <img alt="Daily downloads of Observable Plot" src="https://observablehq.observablehq.cloud/oss-analytics/@observablehq/plot/downloads.svg">
  </picture>
</a>

<sub>Daily downloads of Observable Plot · [oss-analytics](https://observablehq.observablehq.cloud/oss-analytics/)</sub>

## Plot algebra

The `./algebra` export renders a compiled [plan](./src/algebra.d.ts) with Observable Plot. The plan is plain data. Its producer chooses the two scales, tick labels, mark order and series. Each point has a stable key, display coordinates, an exact title and text for a text mark. This separation lets an evaluator work with exact amounts or timestamps that JavaScript numbers cannot represent.

```js
import {render} from "@observablehq/plot/algebra";

const figure = render({
  title: "Open orders",
  x: {scale: "band", label: "City", domain: [0, 1], ticks: [{at: 0, label: "Lima"}, {at: 1, label: "Quito"}]},
  y: {scale: "linear", label: "Orders", domain: [0, 3], ticks: [{at: 0, label: "0"}, {at: 3, label: "3"}]},
  marks: [{
    mark: "barY", name: "Orders",
    data: [
      {key: "Lima", x: 0, y: 3, title: "Lima · 3 orders", text: "3"},
      {key: "Quito", x: 1, y: 1, title: "Quito · 1 order", text: "1"}
    ]
  }]
});
```

This export is specific to this fork. Install it from GitHub, or alias it as `plot-algebra` and import from `plot-algebra/algebra`. Pass `{document, className}` as the second argument to render in a DOM implementation outside the browser. A fixed class name makes the embedded style reproducible.

Each series draws one path or a set of points. Bars and areas start at zero. A zero-length bar has a transparent tick at the baseline so it can still be picked. Supply one series per group in path order and compute any totals before rendering. Marks with the same name share a color. The host can set the palette, dimensions and margins. The plan contains no Plot callbacks, links, markup or executable expressions. The original Plot API remains at the package root.

For full control, import Plot from the package root. `options` returns ordinary Plot options. Its second argument can override any top-level option. Prepare a fresh set of marks per figure.

```js
import * as Plot from "plot-algebra";
import {options} from "plot-algebra/algebra";

const base = options(plan, {height: 300});
const figure = Plot.plot({
  ...base,
  marks: [...base.marks, Plot.ruleY([0]), Plot.frame()]
});
container.append(figure);
```

The optional browser entry works in plain HTML and in a virtual DOM. Register the element once. Assign a plan to `host.plan`, or set `data-plan` to JSON via an escaping HTML writer. Assign `null` to clear the drawing. The element owns its children. It uses light DOM, so ordinary CSS reaches the plot, including `[data-plot-key]`, `[data-plot-row]` and `[aria-current]`. Set `data-colors` to space-separated colors. A click emits a bubbling `change` with the source key as `element.value` and `{key, row}` as its detail. Set or remove `data-selected` to highlight that key across layers without a redraw.

```js
import {PlotElement} from "plot-algebra/element";

customElements.define("plot-algebra", PlotElement);
const host = document.createElement("plot-algebra");
host.plan = plan;
host.addEventListener("plot:prepare", ({detail: {Plot, options}}) => {
  options.marks.push(Plot.frame());
});
host.addEventListener("plot:render", ({detail: {figure, signal}}) => {
  figure.addEventListener("input", () => inspect(figure.value), {signal});
});
host.addEventListener("change", () => (host.dataset.selected = host.value));
container.append(host);
```

Both plot events bubble. The prepare listener can add marks, projections, transforms or pointer interactions. The render listener can read `figure.scale`, attach an overlay or bind a canvas. Release resources on the supplied signal's abort. The element aborts before replacing the drawing on changes of plan, palette or available width, and when disconnected. A non-null `figure.value` clears with a final `input` before abort. The application still controls `data-selected`. `host.redraw()` requests the same cycle. A drawing error emits `plot:error` with the exception as detail. Keep executable code in application modules. The plan contains only data.

For other plan types, extend `PlotHost<P>` from the same module. Its `options` method runs before `plot:prepare` with the current plan, defaults and abort signal. It returns native Plot options with a marks array. The host takes care of resizing, events, selection and teardown.

```ts
import * as Plot from "plot-algebra";
import {PlotHost} from "plot-algebra/element";
import type {RenderOptions} from "plot-algebra/algebra";

class Counts extends PlotHost<string[]> {
  options(data: string[], {document, width}: RenderOptions) {
    return {document, width, marks: [Plot.barY(data, Plot.groupX({y: "count"}, {x: Plot.identity}))]};
  }
}
customElements.define("count-categories", Counts);
```

## Documentation 📚

https://observablehq.github.io/plot/

## Examples 🖼️

https://observablehq.com/@observablehq/plot-gallery

## Releases 🚀

See our [CHANGELOG](https://github.com/observablehq/plot/blob/main/CHANGELOG.md) and summary [release notes](https://github.com/observablehq/plot/releases).

## Getting help 🏠

See our [community guide](https://observablehq.github.io/plot/community).

## Contributing 🙏

See [CONTRIBUTING.md](./CONTRIBUTING.md).
