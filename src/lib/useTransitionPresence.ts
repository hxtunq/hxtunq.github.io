import { useEffect, useState } from "react";

/** Keep a CSS surface mounted until its token-defined exit has finished. */
export function useTransitionPresence(open: boolean, closeToken: string) {
  const [mounted, setMounted] = useState(open);
  const [state, setState] = useState<"" | "is-open" | "is-closing">("");

  useEffect(() => {
    let frame = 0;
    let nextFrame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (open) {
      setMounted(true);
      if (reduced) setState("is-open");
      else {
        // Paint the resting state before starting the CSS transition.
        frame = requestAnimationFrame(() => {
          nextFrame = requestAnimationFrame(() => setState("is-open"));
        });
      }
    } else {
      setState("is-closing");
      const value = getComputedStyle(document.documentElement).getPropertyValue(closeToken).trim();
      const duration = (parseFloat(value) || 0) * (value.endsWith("ms") ? 1 : 1000);
      timer = setTimeout(() => {
        setMounted(false);
        setState("");
      }, reduced ? 0 : duration);
    }
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(nextFrame);
      clearTimeout(timer);
    };
  }, [open, closeToken]);

  return { mounted, state };
}
