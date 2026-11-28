"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import { INTRO_HYDRATED_EVENT, INTRO_TIMING, introAllowed, runIntro } from "@/lib/intro";

export function IntroRouteEntry({ source }: { source: string }) {
  const script = useRef<HTMLScriptElement>(null);

  useLayoutEffect(() => {
    // React inserts, but does not execute, a script on a client-side route entry.
    // On document loads the parser already handled this world, including skips.
    const world = script.current?.parentElement;
    if (world && !world.hasAttribute("data-intro")) {
      return runIntro(world, introAllowed, INTRO_TIMING, true);
    }
  }, []);

  useEffect(() => {
    // Passive effects run after the whole home tree has hydrated in one commit: the navbar
    // and the islands now respond, so the parser-started intro may reveal them.
    window.dispatchEvent(new Event(INTRO_HYDRATED_EVENT));
  }, []);

  return <script ref={script} dangerouslySetInnerHTML={{ __html: source }} />;
}
