"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckIcon } from "../components/icons";

type SkillOption = { key: string; label: string; count: number };

/** One-line, horizontally scrolling skill filters with arrows that appear only when there's more to see. */
export default function SkillRail({
  options,
  selected,
  onToggle,
}: {
  options: SkillOption[];
  selected: string[];
  onToggle: (key: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  function measure() {
    const el = ref.current;
    if (!el) return;
    const start = el.scrollLeft > 2;
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setEdges((old) => (old.start === start && old.end === end ? old : { start, end }));
  }

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [options]);

  function page(direction: 1 | -1) {
    const el = ref.current;
    el?.scrollBy({ left: direction * el.clientWidth * 0.7, behavior: "smooth" });
  }

  return (
    <div className="rail" data-start={edges.start || undefined} data-end={edges.end || undefined}>
      {edges.start && (
        <button type="button" className="rail-arrow rail-arrow-start" onClick={() => page(-1)} aria-label="Scroll skills back">
          <ArrowLeft />
        </button>
      )}
      <div ref={ref} className="rail-track" role="group" aria-label="Filter by skill" onScroll={measure}>
        {options.map((option) => {
          const on = selected.includes(option.key);
          return (
            <button key={option.key} type="button" className="skill-filter" aria-pressed={on} onClick={() => onToggle(option.key)}>
              {on && <CheckIcon />}
              {option.label}
              <span className="skill-filter-count">{option.count}</span>
            </button>
          );
        })}
      </div>
      {edges.end && (
        <button type="button" className="rail-arrow rail-arrow-end" onClick={() => page(1)} aria-label="Show more skills">
          <ArrowRight />
        </button>
      )}
    </div>
  );
}
