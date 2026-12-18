// A compiler supplies ordered series, positions and labels. Only the host supplies
// presentation options. In particular, a row can never supply a Plot transform,
// an accessor, a URL or a CSS color.
import {select} from "d3";
import {areaX, areaY, barX, barY, cell, dot, line, plot, text, tickX, tickY} from "./index.js";

function axis({scale, label, domain, ticks}) {
  const labels = new Map(ticks.map(({at, label}) => [at, label]));
  return {
    type: scale,
    label,
    labelArrow: "none",
    domain,
    ticks: Array.from(labels.keys()),
    tickFormat: (at) => labels.get(at),
    grid: scale === "linear",
    nice: false
  };
}

function layer({mark, name, data}) {
  const color = {value: () => name, scale: "color"};
  const point = {
    x: "x",
    y: "y",
    title: "title",
    ariaLabel: "key",
    // The mark binds each glyph to a source index, including after Plot
    // filters or reorders the index. Paths have separate sample glyphs.
    render(index, scales, values, dimensions, context, next) {
      const g = next(index, scales, values, dimensions, context);
      select(g)
        .selectChildren()
        .attr("data-plot-key", (i) => data[i]?.key)
        .attr("data-plot-row", (i) => data[i]?.row);
      return g;
    }
  };
  // Varying a path's title or ariaLabel by row would split the path. Give
  // the samples their own hit targets, including when there is only one.
  const path = (shape) => [shape, dot(data, {...point, r: 3, fill: data.length === 1 ? color : "transparent"})];
  switch (mark) {
    case "dot":
      return dot(data, {...point, fill: color});
    case "line":
      return path(line(data, {x: "x", y: "y", stroke: color, z: null}));
    case "areaX":
      return path(areaX(data, {x1: 0, x2: "x", y: "y", z: null, fill: color, fillOpacity: 0.25}));
    case "areaY":
      return path(areaY(data, {x: "x", y1: 0, y2: "y", z: null, fill: color, fillOpacity: 0.25}));
    case "barX":
      return barX(data, {...point, x1: 0, x2: "x", fill: color});
    case "barY":
      return barY(data, {...point, y1: 0, y2: "y", fill: color});
    case "cell":
      return cell(data, {...point, fill: color, inset: 1});
    case "tickX":
      return tickX(data, {...point, stroke: color, strokeWidth: 2});
    case "tickY":
      return tickY(data, {...point, stroke: color, strokeWidth: 2});
    case "text":
      return text(data, {...point, text: "text", fill: color});
    default:
      throw new Error(`Unknown series mark "${mark}". Use a mark supported by plot-algebra.`);
  }
}

export function options({title, x, y, marks}, {colors, marks: customMarks, ...overrides} = {}) {
  const domain = Array.from(new Set(marks.map(({name}) => name)));
  return {
    title,
    ariaLabel: title ?? undefined,
    x: axis(x),
    y: axis(y),
    color: {type: "ordinal", domain, range: colors, legend: domain.length > 1},
    marks: customMarks ?? marks.map(layer),
    ...overrides
  };
}

export function render(plan, overrides) {
  return plot(options(plan, overrides));
}
