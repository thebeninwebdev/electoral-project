"use client";
import { useEffect, useRef, useState } from "react";

export function AnimatedCount({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);
  const current = useRef(value);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const from = current.current;
    let frame = 0;
    const start = performance.now();
    function tick(now: number) {
      const progress = reduced.matches ? 1 : Math.min((now - start) / 750, 1);
      const next = Math.round(
        from + (value - from) * (1 - Math.pow(1 - progress, 3)),
      );
      current.current = next;
      setDisplay(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return (
    <span className="tabular-nums">
      <span className="sr-only">{value.toLocaleString("en-NG")}</span>
      <span aria-hidden="true">{display.toLocaleString("en-NG")}</span>
    </span>
  );
}
