/** `budget` caps the night from navigation start: the page waits for itself, never longer than this. */
export const INTRO_TIMING = { minimum: 250, play: 1700, budget: 5000 } as const;

/** Dispatched once React has hydrated the home world, so the navbar works before it is shown. */
export const INTRO_HYDRATED_EVENT = "mayofy:hydrated";

type IntroSignals = {
  reducedMotion: boolean;
  saveData: boolean;
  visible: boolean;
  hash: string;
  navigationType: string;
};

export function introAllowed(signals: IntroSignals): boolean {
  if (signals.reducedMotion || signals.saveData || !signals.visible) return false;
  if (signals.hash !== "" && signals.hash !== "#" && signals.hash !== "#inicio") return false;
  return signals.navigationType !== "back_forward";
}

type Timing = { minimum: number; play: number; budget: number };

/** Runs before the first landing content is parsed. The inline copy has no module dependencies. */
export function runIntro(world: HTMLElement | null, allowed: typeof introAllowed, timing: Timing, clientEntry = false) {
  if (!world) return;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (!allowed({
    reducedMotion: motion.matches || document.documentElement.dataset.motionTier === "reduced",
    saveData: Boolean(connection?.saveData),
    visible: document.visibilityState === "visible",
    hash: window.location.hash,
    navigationType: clientEntry ? "navigate" : navigation?.type ?? "navigate",
  })) {
    world.setAttribute("data-intro", "done");
    return;
  }

  const landing = world;
  // Taps on the dark sky are not a request to see an unfinished page; the keyboard still skips it.
  const exits = ["keydown", "pagehide"];
  const taps = ["wheel", "touchstart", "pointerdown"];
  let phase = "wait";
  let minimumElapsed = false;
  let artReady = false;
  let hydrated = clientEntry;
  let warming = false;
  let warmed = false;
  let deadlineReached = false;
  let frame = 0;
  let holdTimer = 0;
  let endTimer = 0;
  const observer = new MutationObserver(findArt);
  // A document load counts from navigation start: the reader has been waiting since the tap.
  const budget = Math.max(0, timing.budget - (clientEntry ? 0 : performance.now()));
  const deadlineTimer = window.setTimeout(onDeadline, budget);

  function finish() {
    if (phase === "done") return;
    phase = "done";
    landing.setAttribute("data-intro", phase);
    observer.disconnect();
    window.cancelAnimationFrame(frame);
    window.clearTimeout(holdTimer);
    window.clearTimeout(endTimer);
    window.clearTimeout(deadlineTimer);
    for (const event of exits) window.removeEventListener(event, finish, true);
    for (const event of taps) window.removeEventListener(event, onTap, true);
    window.removeEventListener("scroll", onScroll, true);
    window.removeEventListener("mayofy:hydrated", onHydrated);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    motion.removeEventListener("change", finish);
  }

  function onTap() {
    if (phase === "play") finish();
  }

  function onScroll() {
    if (window.scrollY > 0) finish();
  }

  function onVisibilityChange() {
    if (document.visibilityState !== "visible") finish();
  }

  function onHydrated() {
    hydrated = true;
    if (artReady) warmIslands();
    playWhenReady();
  }

  function onDeadline() {
    // Out of budget: light whatever is ready. Without the hero art there is no dawn to show.
    if (!artReady) return finish();
    deadlineReached = true;
    minimumElapsed = true;
    playWhenReady();
  }

  function playWhenReady() {
    if (phase !== "wait" || !artReady) return;
    if (!deadlineReached && !(minimumElapsed && hydrated && warmed)) return;
    phase = "play";
    landing.setAttribute("data-intro", phase);
    window.clearTimeout(deadlineTimer);
    endTimer = window.setTimeout(finish, timing.play);
  }

  function shown(image: HTMLImageElement) {
    return image.parentElement !== null && window.getComputedStyle(image.parentElement).display !== "none";
  }

  function warmIslands() {
    if (warming) return;
    warming = true;
    // Lazy island pictures would otherwise start loading only when a fast scroll or a nav jump
    // reaches them. Fetch and decode them behind the night sky instead.
    const pictures = Array.from(landing.querySelectorAll<HTMLImageElement>("main > :not(.dawn) .plate__picture img"))
      .filter(shown);
    for (const image of pictures) image.loading = "eager";
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    // A failed island picture still leaves its section usable; it is just not worth waiting for.
    Promise.all([fonts, ...pictures.map((image) => image.decode().catch(() => undefined))]).then(() => {
      warmed = true;
      playWhenReady();
    });
  }

  function findArt() {
    // Buttons follow both pictures in the server HTML: do not start from a partially parsed hero.
    if (!landing.querySelector(".dawn__actions")) return;
    observer.disconnect();
    // The desktop-only cutout's mobile source is a hidden placeholder, not hero art.
    const images = Array.from(landing.querySelectorAll<HTMLImageElement>(".dawn .plate__picture img")).filter(shown);
    if (images.length === 0) return finish();
    Promise.all(images.map((image) => image.decode())).then(() => {
      artReady = true;
      // Hero art, then the app code, then the islands: on a slow connection the pictures would
      // otherwise take bandwidth from the scripts that make the navbar work. Hydration implies
      // the whole document was parsed.
      if (hydrated) warmIslands();
      playWhenReady();
    }, finish);
  }

  landing.setAttribute("data-intro", phase);
  for (const event of exits) window.addEventListener(event, finish, { capture: true, passive: true });
  for (const event of taps) window.addEventListener(event, onTap, { capture: true, passive: true });
  window.addEventListener("scroll", onScroll, { capture: true, passive: true });
  window.addEventListener("mayofy:hydrated", onHydrated);
  document.addEventListener("visibilitychange", onVisibilityChange);
  motion.addEventListener("change", finish);
  observer.observe(landing, { childList: true, subtree: true });
  findArt();
  // Count from the first frame opportunity rather than navigation/network time.
  frame = window.requestAnimationFrame(() => {
    holdTimer = window.setTimeout(() => {
      minimumElapsed = true;
      playWhenReady();
    }, timing.minimum);
  });
  return finish;
}

export function introScript() {
  return `(${runIntro.toString()})(document.currentScript?.parentElement,${introAllowed.toString()},${JSON.stringify(INTRO_TIMING)});`;
}
