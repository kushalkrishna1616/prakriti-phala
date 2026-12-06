import type gsapType from "gsap";
import type { ScrollTrigger as ScrollTriggerType } from "gsap/ScrollTrigger";

export interface GsapModules {
  gsap: typeof gsapType;
  ScrollTrigger: typeof ScrollTriggerType;
}

/**
 * Dynamic GSAP + ScrollTrigger loader prepared for Phase 3 PourScroll.
 * Keeps GSAP out of the initial homepage critical bundle until needed.
 */
export async function loadGsapScrollTrigger(): Promise<GsapModules> {
  const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
    import("gsap"),
    import("gsap/ScrollTrigger"),
  ]);

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  return { gsap, ScrollTrigger };
}
