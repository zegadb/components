import { test } from "node:test";
import assert from "node:assert/strict";
import { attachHover } from "./hover.ts";
import { theme } from "./theme.ts";
import type { Hover } from "./chart.ts";

class FakeStyle {
  readonly props = new Map<string, string>();
  [key: string]: unknown;
  setProperty(name: string, value: string) { this.props.set(name, value); }
  getPropertyValue(name: string) { return this.props.get(name) ?? ""; }
}

class FakeNode {
  readonly tagName: string;
  readonly style = new FakeStyle();
  readonly children: FakeNode[] = [];
  readonly attrs = new Map<string, string>();
  readonly listeners = new Map<string, ((e: unknown) => void)[]>();
  textContent = "";
  parentElement: FakeNode | null = null;
  readonly ownerDocument: FakeDocument;
  readonly clientWidth = 400;
  readonly offsetWidth = 120;
  readonly offsetHeight = 48;
  readonly viewBox = { baseVal: { width: 400 } };
  constructor(tagName: string, doc: FakeDocument) {
    this.tagName = tagName;
    this.ownerDocument = doc;
  }
  setAttribute(k: string, v: string) { this.attrs.set(k, v); }
  appendChild(c: FakeNode) { c.parentElement = this; this.children.push(c); return c; }
  append(...cs: FakeNode[]) { for (const c of cs) this.appendChild(c); }
  replaceChildren(...cs: FakeNode[]) { this.children.length = 0; this.append(...cs); }
  remove() { if (this.parentElement) this.parentElement.children.splice(this.parentElement.children.indexOf(this), 1); this.parentElement = null; }
  addEventListener(type: string, fn: (e: unknown) => void) { this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]); }
  removeEventListener(type: string, fn: (e: unknown) => void) { this.listeners.set(type, (this.listeners.get(type) ?? []).filter((f) => f !== fn)); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 400, height: 200 }; }
  dispatch(type: string, e: unknown) { for (const fn of this.listeners.get(type) ?? []) fn(e); }
}

class FakeDocument {
  readonly defaultView: { CSS?: { supports?: (prop: string, val: string) => boolean } } | null;
  constructor(supportsSquircle: boolean | null) {
    this.defaultView = supportsSquircle === null ? {} : { CSS: { supports: (p, v) => supportsSquircle && p === "corner-shape" && v === "squircle" } };
  }
  createElement(tag: string) { return new FakeNode(tag, this); }
  createElementNS(_ns: string, tag: string) { return new FakeNode(tag, this); }
}

const HOVER: Hover = {
  plot: { x: 40, y: 20, width: 320, height: 140 },
  columns: [
    { x: 100, title: "2026-11-10", rows: [{ label: "RY.TO", value: "$170.00", colour: "#0C8B43", y: 80 }] },
  ],
};

function setup(supportsSquircle: boolean | null) {
  const doc = new FakeDocument(supportsSquircle);
  const host = doc.createElement("div");
  const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
  host.appendChild(svg);
  const detach = attachHover(svg as unknown as SVGSVGElement, HOVER, theme("zega", "light"));
  const tip = host.children.find((c) => c !== svg)!;
  return { svg, tip, detach };
}

test("hover tooltip adopts corner-shape: squircle with 12 px radius when supported; series dash stays round", () => {
  const { svg, tip, detach } = setup(true);
  assert.equal(tip.style.getPropertyValue("corner-shape"), "squircle");
  assert.equal(tip.style.borderRadius, "12px");
  svg.dispatch("pointermove", { clientX: 100 });
  const key = tip.children[1]?.children[0];
  assert.ok(key, "tooltip renders the series colour dash");
  assert.equal(key.style.borderRadius, "2px");
  assert.equal(key.style.getPropertyValue("corner-shape"), "");
  detach();
});

test("hover tooltip falls back to 8 px circular radius when corner-shape: squircle is unsupported", () => {
  for (const support of [false, null] as const) {
    const { tip, detach } = setup(support);
    assert.equal(tip.style.getPropertyValue("corner-shape"), "");
    assert.equal(tip.style.borderRadius, "8px");
    detach();
  }
});
