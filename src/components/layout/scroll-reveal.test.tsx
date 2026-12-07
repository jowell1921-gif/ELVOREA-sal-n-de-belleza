import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ScrollReveal } from "./scroll-reveal";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

/** IntersectionObserver de prueba: permite simular que un elemento entra en pantalla. */
let trigger: (elements: Element[]) => void = () => {};
class FakeObserver {
  observed = new Set<Element>();
  constructor(callback: IntersectionObserverCallback) {
    trigger = (elements) =>
      callback(
        elements.map((target) => ({ target, isIntersecting: true }) as IntersectionObserverEntry),
        this as unknown as IntersectionObserver,
      );
  }
  observe(element: Element) {
    this.observed.add(element);
  }
  unobserve(element: Element) {
    this.observed.delete(element);
  }
  disconnect() {}
}

function setMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduce && query.includes("reduce") }));
}

function addReveal(top: number) {
  const element = document.createElement("div");
  element.className = "reveal";
  element.getBoundingClientRect = () => ({ top }) as DOMRect;
  document.body.append(element);
  return element;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  delete document.documentElement.dataset["revealReady"];
  document.body.innerHTML = "";
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("ScrollReveal", () => {
  it("lo visible al cargar no se oculta; lo de abajo aparece escalonado al entrar", () => {
    setMotion(false);
    const visible = addReveal(100);
    const below = [addReveal(2000), addReveal(2100)];
    render(<ScrollReveal />);

    expect(document.documentElement.dataset["revealReady"]).toBe("");
    expect(visible.className).toContain("is-in");
    expect(below[0]!.className).not.toContain("is-in");

    trigger(below);
    expect(below.map((element) => element.style.getPropertyValue("--reveal-delay"))).toEqual([
      "0ms",
      "90ms",
    ]);
    expect(below[1]!.className).toContain("is-in");

    vi.advanceTimersByTime(1300);
    expect(below[1]!.className).toContain("reveal-done");
  });

  it("con «reducir movimiento» no oculta nada", () => {
    setMotion(true);
    addReveal(2000);
    render(<ScrollReveal />);
    expect(document.documentElement.dataset["revealReady"]).toBeUndefined();
  });
});
