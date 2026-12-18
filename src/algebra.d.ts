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
  /** Source index, kept as text when the producer sends exact integers. */
  readonly row?: string | number;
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

/** Trusted application options. Top-level properties replace the corresponding
 * defaults. Supply colors to set a palette without replacing the color scale. */
export interface RenderOptions extends PlotOptions {
  colors?: readonly string[];
}

/** The same mark objects and scales used by render, before Plot.plot.
 * Compose them with any Plot transform, mark, projection or interaction. */
export function options(
  plan: Plan,
  overrides?: RenderOptions
): PlotOptions & {marks: NonNullable<PlotOptions["marks"]>};

/** Draw a compiled plan with Plot. Pass document for rendering outside the browser. */
export function render(plan: Plan, options?: RenderOptions): (SVGSVGElement | HTMLElement) & Plot;
