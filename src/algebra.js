// A compiler supplies ordered series, positions and labels. Only the host supplies
// presentation options. In particular, a row can never supply a Plot transform,
// an accessor, a URL or a CSS color.
import {select} from "d3";
import {defaultWidth} from "./marks/text.js";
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
  // A zero-length SVG rect has no hit area. Give just those rows a
  // transparent tick at the baseline, keeping one target per sample.
  const bar = (make, tick, axis) => {
    const init = {...point, [axis + "1"]: 0, [axis + "2"]: axis, fill: color};
    const zero = (d) => d[axis] === 0;
    if (!data.some(zero)) return make(data, init);
    return [
      make(data, {...init, filter: (d) => !zero(d)}),
      tick(data, {...point, filter: zero, stroke: "transparent", strokeWidth: 8})
    ];
  };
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
      return bar(barX, tickX, "x");
    case "barY":
      return bar(barY, tickY, "y");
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

// Use Plot's own text metrics. The caller can still override every margin
// and tick setting. Width changes affect the labels, never the samples.
function tickWidth(axis) {
  return Math.ceil(axis.ticks.reduce((w, t) => Math.max(w, defaultWidth(t.label)), 0) * 0.12);
}

export function options({title, x, y, marks}, {colors, marks: customMarks, ...overrides} = {}) {
  const {width = 640, margin} = overrides;
  const label = tickWidth(x);
  const edge = x.scale === "linear" ? Math.ceil(label / 2) + 4 : 0;
  const left = Math.min(width / 3, Math.max(40, edge, tickWidth(y) + (y.scale === "band" ? 30 : 14)));
  const right = Math.min(width / 4, Math.max(20, edge));
  const rotate = (label + 6) * (x.ticks.length - (x.scale === "linear" ? 1 : 0)) > width - left - right;
  const domain = Array.from(new Set(marks.map(({name}) => name)));
  return {
    title,
    ariaLabel: title ?? undefined,
    marginLeft: margin ?? (rotate ? Math.max(left, Math.min(width / 3, label * 0.8)) : left),
    marginRight: margin ?? right,
    marginBottom: margin ?? (rotate ? Math.ceil(label * 0.8) + 36 : 42),
    x: {...axis(x), tickRotate: rotate ? -45 : 0},
    y: axis(y),
    color: {type: "ordinal", domain, range: colors, legend: domain.length > 1},
    marks: customMarks ?? (marks.length ? marks.map(layer) : [text(["No rows"], {frameAnchor: "middle"})]),
    ...overrides
  };
}

export function render(plan, overrides) {
  return plot(options(plan, overrides));
}
