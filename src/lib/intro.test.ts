import { afterEach, describe, expect, it, vi } from "vitest";

import { INTRO_HYDRATED_EVENT, introAllowed, introScript } from "@/lib/intro";

const top = {
  reducedMotion: false, saveData: false, visible: true, hash: "", navigationType: "navigate",
};

describe("introAllowed", () => {
  it("plays on every entry or reload at the top", () => {
    expect(introAllowed(top)).toBe(true);
    expect(introAllowed({ ...top, hash: "#inicio" })).toBe(true);
    expect(introAllowed({ ...top, hash: "#" })).toBe(true);
    expect(introAllowed({ ...top, navigationType: "reload" })).toBe(true);
  });

  it("preserves motion, data, background-tab and scroll-restoration bypasses", () => {
    expect(introAllowed({ ...top, reducedMotion: true })).toBe(false);
    expect(introAllowed({ ...top, saveData: true })).toBe(false);
    expect(introAllowed({ ...top, visible: false })).toBe(false);
    expect(introAllowed({ ...top, hash: "#packs" })).toBe(false);
    expect(introAllowed({ ...top, navigationType: "back_forward" })).toBe(false);
  });
});

function openLanding({ hideCutout = false, sinceNavigation = 0 } = {}) {
  vi.useFakeTimers();
  const sky = new Map<string, string>();
  const plate = Promise.withResolvers<void>();
  const cutout = Promise.withResolvers<void>();
  const island = Promise.withResolvers<void>();
  const islandImage = { parentElement: { display: "block" }, loading: "lazy", decode: () => island.promise };
  let markupReady = false;
  let parsed = () => {};
  const landing = {
    setAttribute: (name: string, value: string) => sky.set(name, value),
    querySelector: () => markupReady ? {} : null,
    querySelectorAll: (selector: string) => selector.startsWith(".dawn") ? [
      { parentElement: { display: "block" }, decode: () => plate.promise },
      { parentElement: { display: hideCutout ? "none" : "block" }, decode: () => cutout.promise },
    ] : [islandImage, { parentElement: { display: "none" }, loading: "lazy", decode: () => new Promise(() => {}) }],
  };
  const browser = Object.assign(new EventTarget(), {
    matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
    location: { hash: "" },
    getComputedStyle: (element: { display: string }) => element,
    setTimeout,
    clearTimeout,
    requestAnimationFrame: (callback: () => void) => setTimeout(callback, 0),
    cancelAnimationFrame: clearTimeout,
  });
  vi.stubGlobal("window", browser);
  vi.stubGlobal("document", Object.assign(new EventTarget(), {
    currentScript: { parentElement: landing }, documentElement: { dataset: {} }, visibilityState: "visible",
    readyState: "complete", fonts: { ready: Promise.resolve() },
  }));
  vi.stubGlobal("navigator", {});
  vi.stubGlobal("performance", { now: () => sinceNavigation, getEntriesByType: () => [] });
  vi.stubGlobal("MutationObserver", class {
    constructor(callback: () => void) { parsed = callback; }
    observe() {}
    disconnect() {}
  });
  new Function(introScript())();
  return {
    browser, plate, cutout, island, islandImage,
    phase: () => sky.get("data-intro"),
    parseHero: () => { markupReady = true; parsed(); },
    hydrate: () => browser.dispatchEvent(new Event(INTRO_HYDRATED_EVENT)),
    /** Hero art decoded, React hydrated and island pictures warmed. */
    ready: () => {
      markupReady = true; parsed();
      plate.resolve(); cutout.resolve(); island.resolve();
      browser.dispatchEvent(new Event(INTRO_HYDRATED_EVENT));
    },
  };
}

describe("landing intro bootstrap", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("holds the night sky for 250 ms with a ready page and keeps the light transition open for 1700 ms", async () => {
    const intro = openLanding();
    expect(intro.phase()).toBe("wait");
    intro.ready();
    await vi.advanceTimersByTimeAsync(249);
    expect(intro.phase()).toBe("wait");
    await vi.advanceTimersByTimeAsync(1);
    expect(intro.phase()).toBe("play");
    await vi.advanceTimersByTimeAsync(1699);
    expect(intro.phase()).toBe("play");
    await vi.advanceTimersByTimeAsync(1);
    expect(intro.phase()).toBe("done");
  });

  it("starts as soon as the last hero picture decodes if loading takes longer than 250 ms", async () => {
    const intro = openLanding();
    intro.parseHero();
    intro.hydrate();
    intro.island.resolve();
    intro.plate.resolve();
    await vi.advanceTimersByTimeAsync(400);
    expect(intro.phase()).toBe("wait");
    intro.cutout.resolve();
    await vi.advanceTimersByTimeAsync(0);
    expect(intro.phase()).toBe("play");
  });

  it("does not wait for the hidden desktop cutout on a narrow viewport", async () => {
    const intro = openLanding({ hideCutout: true });
    intro.parseHero();
    intro.hydrate();
    intro.island.resolve();
    intro.plate.resolve();
    await vi.advanceTimersByTimeAsync(250);
    expect(intro.phase()).toBe("play");
  });

  it("keeps the night until React has hydrated the page", async () => {
    const intro = openLanding();
    intro.parseHero();
    intro.plate.resolve();
    intro.cutout.resolve();
    intro.island.resolve();
    await vi.advanceTimersByTimeAsync(2000);
    expect(intro.phase()).toBe("wait");
    intro.hydrate();
    await vi.advanceTimersByTimeAsync(0);
    expect(intro.phase()).toBe("play");
  });

  it("loads the visible island pictures after the app code and waits for them", async () => {
    const intro = openLanding();
    intro.parseHero();
    intro.plate.resolve();
    intro.cutout.resolve();
    await vi.advanceTimersByTimeAsync(1000);
    expect(intro.islandImage.loading).toBe("lazy");
    intro.hydrate();
    await vi.advanceTimersByTimeAsync(1000);
    expect(intro.islandImage.loading).toBe("eager");
    expect(intro.phase()).toBe("wait");
    intro.island.resolve();
    await vi.advanceTimersByTimeAsync(0);
    expect(intro.phase()).toBe("play");
  });

  it("does not wait on an island picture that fails", async () => {
    const intro = openLanding();
    intro.parseHero();
    intro.hydrate();
    intro.plate.resolve();
    intro.cutout.resolve();
    intro.island.reject(new Error("Missing image"));
    await vi.advanceTimersByTimeAsync(250);
    expect(intro.phase()).toBe("play");
  });

  it("lights the scene 5 s after navigation started even if the page is still loading", async () => {
    const intro = openLanding({ sinceNavigation: 1000 });
    intro.parseHero();
    intro.plate.resolve();
    intro.cutout.resolve();
    await vi.advanceTimersByTimeAsync(3999);
    expect(intro.phase()).toBe("wait");
    await vi.advanceTimersByTimeAsync(1);
    expect(intro.phase()).toBe("play");
  });

  it("ignores taps during the night but lets them end the light transition", async () => {
    const intro = openLanding();
    intro.parseHero();
    for (const name of ["touchstart", "pointerdown", "wheel"]) intro.browser.dispatchEvent(new Event(name));
    expect(intro.phase()).toBe("wait");
    intro.ready();
    await vi.advanceTimersByTimeAsync(250);
    expect(intro.phase()).toBe("play");
    intro.browser.dispatchEvent(new Event("touchstart"));
    expect(intro.phase()).toBe("done");
  });

  it("reveals the landing on keyboard input without consuming it", async () => {
    const intro = openLanding();
    intro.parseHero();
    expect(intro.browser.dispatchEvent(new Event("keydown", { cancelable: true }))).toBe(true);
    expect(intro.phase()).toBe("done");
    intro.ready();
    await vi.advanceTimersByTimeAsync(1000);
    expect(intro.phase()).toBe("done");
  });

  it("does not trap the user behind a broken or stalled hero image", async () => {
    const broken = openLanding();
    broken.parseHero();
    broken.cutout.reject(new Error("Missing image"));
    await vi.advanceTimersByTimeAsync(0);
    expect(broken.phase()).toBe("done");
    const stalled = openLanding();
    stalled.parseHero();
    await vi.advanceTimersByTimeAsync(4999);
    expect(stalled.phase()).toBe("wait");
    await vi.advanceTimersByTimeAsync(1);
    expect(stalled.phase()).toBe("done");
  });
});
