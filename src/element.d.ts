import type * as Plot from "./index.js";
import type {Plan, options, render} from "./algebra.js";

export interface PlotContext {
  /** All Observable Plot exports, from the same instance that draws the figure. */
  readonly Plot: typeof Plot;
  readonly plan: Plan;
  /** Mutable until plot:prepare returns. */
  readonly options: ReturnType<typeof options>;
  /** Aborted before the next render or when the element leaves the document. */
  readonly signal: AbortSignal;
}

export interface PlotRender extends PlotContext {
  readonly figure: ReturnType<typeof render>;
}

declare global {
  interface GlobalEventHandlersEventMap {
    "plot:prepare": CustomEvent<PlotContext>;
    "plot:render": CustomEvent<PlotRender>;
    "plot:error": CustomEvent<unknown>;
  }
}

/** Register with customElements.define. Supply data-plan as JSON, data-colors
 * as space-separated colors, and data-selected as the key to highlight.
 * Clicking a keyed glyph emits change with the key as the element value and
 * {key, row} as its detail. Selection is controlled by the host. */
export class PlotElement extends HTMLElement {
  /** A snapshot of data-plan. Assign null to clear the figure. */
  plan: Plan | null;
  /** The last key picked on this plan, or the empty string. */
  readonly value: string;
  /** Plot interactions bubble input from this figure. A non-null value
   * clears with one final input before the drawing is released. */
  readonly figure: PlotRender["figure"] | undefined;
  /** Coalesced with any attribute or width change in this turn. */
  redraw(): void;
}
