import {group} from "d3";
import * as Plot from "./index.js";
import {options} from "./algebra.js";
import {dispatchValue} from "./plot.js";

// The host owns the attributes. This element owns the light DOM below them.
// A render is one lifetime for listeners, overlays and GPU resources.
export class PlotHost extends HTMLElement {
  static observedAttributes = ["data-plan", "data-colors", "data-selected"];

  #resize;
  #drawing;
  #pending = false;
  #width;
  #figure;
  #targets;
  #value = "";

  // Reflect the same attribute that an HTML writer or virtual DOM supplies.
  get plan() {
    return this.dataset.plan == null ? null : JSON.parse(this.dataset.plan);
  }

  set plan(plan) {
    if (plan == null) delete this.dataset.plan;
    else this.dataset.plan = JSON.stringify(plan);
  }

  get figure() {
    return this.#figure;
  }

  get value() {
    return this.#value;
  }

  connectedCallback() {
    if (getComputedStyle(this).display === "inline") this.style.display = "block";
    if (typeof ResizeObserver !== "undefined") {
      this.#resize = new ResizeObserver(() => {
        if (this.clientWidth !== this.#width) this.redraw();
      });
      this.#resize.observe(this);
    }
    this.redraw();
  }

  disconnectedCallback() {
    this.#resize?.disconnect();
    this.#clear();
  }

  attributeChangedCallback(name, before, after) {
    if (before === after) return;
    if (name === "data-plan") this.#value = "";
    if (!this.isConnected) return;
    if (name === "data-selected") this.#highlight(before, after);
    else this.redraw();
  }

  #clear() {
    // Removing a hovered SVG need not fire pointerleave. Clear its value
    // while the figure is still observable. Selection belongs to the host.
    if (this.#figure?.value != null) dispatchValue(this.#figure, null);
    this.#drawing?.abort();
    this.#drawing = this.#figure = this.#targets = undefined;
    this.replaceChildren();
  }

  // A pointer can move on every frame. Touch only the two rows it visits.
  #highlight(before, after) {
    for (const el of this.#targets?.get(before) ?? []) el.removeAttribute("aria-current");
    for (const el of this.#targets?.get(after) ?? []) el.setAttribute("aria-current", "true");
  }

  redraw() {
    if (this.#pending) return;
    this.#pending = true;
    queueMicrotask(() => {
      this.#clear();
      this.#pending = false;
      if (!this.isConnected) return;
      this.#width = this.clientWidth;
      try {
        const plan = this.plan;
        if (plan == null) return;
        this.#drawing = new AbortController();
        const {signal} = this.#drawing;
        const init = this.options(
          plan,
          {
            document: this.ownerDocument,
            width: this.#width || undefined,
            colors: this.dataset.colors?.trim().split(/\s+/)
          },
          signal
        );
        if (signal.aborted) return;
        const detail = {Plot, plan, options: init, signal};
        this.dispatchEvent(new CustomEvent("plot:prepare", {bubbles: true, detail}));
        if (signal.aborted) return;
        const figure = Plot.plot(init);
        if (signal.aborted) return;
        this.#figure = figure;
        this.#targets = group(figure.querySelectorAll("[data-plot-key]"), (el) => el.getAttribute("data-plot-key"));
        this.append(figure);
        this.#highlight(null, this.dataset.selected);
        figure.addEventListener(
          "click",
          (event) => {
            const mark = event.target.closest("[data-plot-key]");
            if (!mark || !figure.contains(mark)) return;
            this.#value = mark.getAttribute("data-plot-key");
            this.dispatchEvent(
              new CustomEvent("change", {
                bubbles: true,
                detail: {key: this.#value, row: mark.getAttribute("data-plot-row")}
              })
            );
          },
          {signal}
        );
        this.dispatchEvent(new CustomEvent("plot:render", {bubbles: true, detail: {...detail, figure}}));
      } catch (error) {
        this.#clear();
        this.textContent = "This plot could not be drawn. Check the plan and the application’s Plot options.";
        this.dispatchEvent(new CustomEvent("plot:error", {bubbles: true, detail: error}));
      }
    });
  }
}

export class PlotElement extends PlotHost {
  options(plan, defaults) {
    return options(plan, defaults);
  }
}
