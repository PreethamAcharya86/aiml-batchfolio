"use client";

import { useEffect, useRef, useState } from "react";

/** True once the sentinel has scrolled up under the nav bar. */
export function useStuck() {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const navHeight = 60;
    const observer = new IntersectionObserver(
      ([entry]) => setStuck(!entry.isIntersecting && entry.boundingClientRect.top <= navHeight),
      { rootMargin: `-${navHeight}px 0px 0px 0px` },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { sentinelRef, stuck };
}
