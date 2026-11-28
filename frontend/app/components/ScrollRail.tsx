"use client";

import { useEffect, useRef } from "react";

const MIN_THUMB = 44;
const MIN_SQUEEZED = 16;
const INSET = 4;
const IDLE_MS = 1100;
/** Scroll speed, in pixels per millisecond, at which the thumb is fully squeezed. */
const FULL_SPEED = 5;
/** Share of its length the thumb gives up at full speed. */
const SQUEEZE = 0.62;
/** Extra width at full speed, so a short thumb stays easy to see. */
const SWELL = 0.7;
// An under-damped spring: quick to react, with one small bounce on the way back.
const STIFFNESS = 380;
const DAMPING = 17;

/**
 * A floating scroll indicator in place of the native page scrollbar. It takes no
 * layout space, so locking the page for a dialog or menu never shifts anything.
 * The faster you scroll, the shorter and thicker the thumb gets, then it springs back.
 * Wheel, touch and keyboard scrolling stay native; this only shows and drags.
 */
export default function ScrollRail() {
  const railRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rail = railRef.current;
    const thumb = thumbRef.current;
    if (!rail || !thumb) return;
    const root = document.documentElement;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let idle: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    let grab: { y: number; scroll: number } | null = null;

    // Geometry, refreshed whenever the page or window changes size.
    let scrollable = 0;
    let size = MIN_THUMB;
    let travel = 0;

    // Motion state.
    let lastY = window.scrollY;
    let lastTime = 0;
    let speed = 0;
    let squeeze = 0;
    let squeezeVelocity = 0;
    // Which end stays put while squeezing: 1 = bottom (going down), 0 = top (going up).
    let anchor = 0.5;
    let heading = 0.5;

    function measure() {
      const view = window.innerHeight;
      const full = root.scrollHeight;
      scrollable = full - view;
      rail!.dataset.idleHidden = String(scrollable <= 1);
      const track = rail!.clientHeight - INSET * 2;
      size = Math.min(track, Math.max(MIN_THUMB, (view / full) * track));
      travel = Math.max(0, track - size);
    }

    function draw() {
      const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      const length = Math.max(MIN_SQUEEZED, size * (1 - SQUEEZE * squeeze));
      // The leading end stays exactly where an unsqueezed thumb would have it.
      const top = INSET + progress * travel + (size - length) * anchor;
      const width = 1 + SWELL * Math.max(0, squeeze);
      thumb!.style.height = `${length.toFixed(2)}px`;
      thumb!.style.transform = `translate3d(0, ${top.toFixed(2)}px, 0) scaleX(${width.toFixed(3)})`;
    }

    function tick(now: number) {
      frame = 0;
      const elapsed = lastTime ? Math.min(48, now - lastTime) : 16;
      lastTime = now;
      const y = window.scrollY;
      const moved = y - lastY;
      lastY = y;

      // Rise to a new speed at once, then ease off, so the reaction feels immediate.
      speed = Math.max(Math.abs(moved) / elapsed, speed * Math.pow(0.6, elapsed / 16));
      if (speed < 0.02) speed = 0;
      if (moved !== 0) heading = moved > 0 ? 1 : 0;
      anchor += (heading - anchor) * Math.min(1, elapsed / 60);

      const target = grab || calm.matches ? 0 : Math.min(1, speed / FULL_SPEED);
      // Small fixed steps keep the spring stable when frames arrive late.
      for (let left = elapsed / 1000; left > 0; left -= 0.004) {
        const step = Math.min(0.004, left);
        squeezeVelocity += (STIFFNESS * (target - squeeze) - DAMPING * squeezeVelocity) * step;
        squeeze += squeezeVelocity * step;
      }
      squeeze = calm.matches ? 0 : Math.min(1, Math.max(-0.18, squeeze));

      const settled = speed === 0 && Math.abs(squeeze) < 0.002 && Math.abs(squeezeVelocity) < 0.02;
      if (settled) {
        squeeze = 0;
        squeezeVelocity = 0;
        lastTime = 0;
      }
      draw();
      if (!settled) schedule();
    }

    function schedule() {
      frame ||= requestAnimationFrame(tick);
    }

    function wake() {
      rail!.dataset.active = "true";
      clearTimeout(idle);
      idle = setTimeout(() => delete rail!.dataset.active, IDLE_MS);
      schedule();
    }

    function resize() {
      measure();
      schedule();
    }

    function onPointerDown(event: PointerEvent) {
      if (event.button !== 0) return;
      event.preventDefault();
      if (event.target !== thumb) {
        // A click on the track pages towards it.
        const above = event.clientY < thumb!.getBoundingClientRect().top;
        window.scrollBy({ top: (above ? -1 : 1) * window.innerHeight * 0.85, behavior: "smooth" });
        return;
      }
      grab = { y: event.clientY, scroll: window.scrollY };
      rail!.setPointerCapture(event.pointerId);
      rail!.dataset.dragging = "true";
    }

    function onPointerMove(event: PointerEvent) {
      if (!grab || travel <= 0) return;
      const ratio = scrollable / travel;
      window.scrollTo({ top: grab.scroll + (event.clientY - grab.y) * ratio, behavior: "instant" });
    }

    function onPointerUp() {
      grab = null;
      delete rail!.dataset.dragging;
    }

    // The page grows and shrinks as data loads and filters change.
    const observer = new ResizeObserver(resize);
    observer.observe(document.body);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", resize);
    rail.addEventListener("pointerdown", onPointerDown);
    rail.addEventListener("pointermove", onPointerMove);
    rail.addEventListener("pointerup", onPointerUp);
    rail.addEventListener("pointercancel", onPointerUp);
    measure();
    draw();

    return () => {
      observer.disconnect();
      clearTimeout(idle);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", resize);
      rail.removeEventListener("pointerdown", onPointerDown);
      rail.removeEventListener("pointermove", onPointerMove);
      rail.removeEventListener("pointerup", onPointerUp);
      rail.removeEventListener("pointercancel", onPointerUp);
    };
  }, []);

  return (
    <div ref={railRef} className="scroll-rail" aria-hidden="true">
      <div ref={thumbRef} className="scroll-thumb" />
    </div>
  );
}
