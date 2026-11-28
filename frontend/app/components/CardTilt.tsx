"use client";

import { useEffect } from "react";

const CARDS = ".card, .contributors-rail";
const MAX_DEGREES = 5;
/** Larger cards tilt less, so their edges move about as far as a small card's. */
const SIZE_FACTOR = 1800;

/**
 * One listener for the whole site: feeds the pointer position to whichever card is
 * under the mouse. globals.css turns the variables into the tilt and spotlight.
 */
export default function CardTilt() {
  useEffect(() => {
    let current: HTMLElement | null = null;

    function release() {
      current?.style.removeProperty("--rx");
      current?.style.removeProperty("--ry");
      current = null;
    }

    function track(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const target = event.target instanceof Element ? event.target : null;
      const card = target?.closest<HTMLElement>(CARDS) ?? null;
      if (card !== current) release();
      if (!card) return;
      current = card;
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      const degrees = Math.min(MAX_DEGREES, SIZE_FACTOR / Math.max(box.width, box.height));
      card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      card.style.setProperty("--rx", `${((0.5 - y) * degrees).toFixed(2)}deg`);
      card.style.setProperty("--ry", `${((x - 0.5) * degrees).toFixed(2)}deg`);
    }

    document.addEventListener("pointermove", track, { passive: true });
    document.documentElement.addEventListener("pointerleave", release);
    return () => {
      document.removeEventListener("pointermove", track);
      document.documentElement.removeEventListener("pointerleave", release);
      release();
    };
  }, []);

  return null;
}
