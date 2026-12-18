import type {Plot, PlotOptions} from "./plot.js";

/** A single scale shared by all layers. Band domains list positions in order.
 * Linear domains give the two endpoints, with zero at the origin for lengths. */
export interface Axis {
  readonly scale: "band" | "linear";
  readonly label: string;
  readonly domain: readonly number[];
  readonly ticks: readonly {readonly at: number; readonly label: string}[];
}

/** Positions are display coordinates. The title preserves the original values. */
export interface Point {
  readonly x: number;
  readonly y: number;
  readonly key: string;
  readonly title: string;
  readonly text: string;
}

/** One ordered path or set of independent marks. Series with the same name
 * share a color even across layers. No implicit aggregation or stacking. */
export interface Series {
  readonly mark: "dot" | "line" | "areaX" | "areaY" | "barX" | "barY" | "cell" | "tickX" | "tickY" | "text";
  readonly name: string;
  readonly data: readonly Point[];
}

export interface Plan {
  readonly title?: string | null;
  readonly x: Axis;
  readonly y: Axis;
  readonly marks: readonly Series[];
}

export interface RenderOptions
  extends Pick<PlotOptions, "document" | "className" | "width" | "height" | "marginLeft" | "marginBottom"> {
  colors?: readonly string[];
}

/** Draw a compiled plan with Plot. Pass document for rendering outside the browser. */
export function render(plan: Plan, options?: RenderOptions): (SVGSVGElement | HTMLElement) & Plot;
