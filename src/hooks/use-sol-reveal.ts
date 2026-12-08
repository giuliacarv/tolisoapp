import { useEffect } from "react";

/** Reveals Solaris sections as they enter view; content stays visible without JS. */
export function useSolReveal() {
  useEffect(() => {
    const targets = [...document.querySelectorAll<HTMLElement>(".theme-solaris [data-sol-reveal]")];

    if (!targets.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    if (!("IntersectionObserver" in window)) {
      targets.forEach((target) => target.setAttribute("data-sol-reveal", "seen"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-sol-reveal", "seen");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -4% 0px" },
    );

    targets.forEach((target) => {
      target.setAttribute("data-sol-reveal", "pending");
      observer.observe(target);
    });

    return () => observer.disconnect();
  }, []);
}
