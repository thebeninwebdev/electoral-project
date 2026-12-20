"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./voter-card.module.css";

const FULL_WINDOW_MS = 24 * 60 * 60 * 1000;

function remainingParts(expiresAt: string) {
  const remaining = Math.max(0, Date.parse(expiresAt) - Date.now());
  return {
    remaining,
    ratio: Math.min(1, remaining / FULL_WINDOW_MS),
    hours: Math.floor(remaining / 3_600_000),
    minutes: Math.floor((remaining % 3_600_000) / 60_000),
    seconds: Math.floor((remaining % 60_000) / 1_000),
  };
}

export function VoterCardCountdown({
  expiresAt,
  onExpire,
}: {
  expiresAt: string;
  onExpire: () => void;
}) {
  const [parts, setParts] = useState(() => remainingParts(expiresAt));
  const announced = useRef(false);

  useEffect(() => {
    announced.current = false;
    const update = () => {
      const next = remainingParts(expiresAt);
      setParts(next);
      if (next.remaining === 0 && !announced.current) {
        announced.current = true;
        onExpire();
      }
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt, onExpire]);

  const pad = (value: number) => String(value).padStart(2, "0");
  const urgencyColor =
    parts.remaining < 15 * 60_000
      ? "bg-[#9e3f2d]"
      : parts.remaining < 2 * 3_600_000
        ? "bg-[#b0873c]"
        : "bg-[#14694C]";

  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#526059]">
          Activation window
        </span>
        <span
          className={`${styles.mono} text-[15px] font-medium tracking-[0.06em] text-[#15201C] tabular-nums`}
          aria-hidden="true"
        >
          {pad(parts.hours)}:{pad(parts.minutes)}:{pad(parts.seconds)}
        </span>
      </div>
      <div
        className="h-[2px] w-full overflow-hidden rounded-full bg-[#15201C]/10"
        aria-hidden="true"
      >
        <div
          className={`h-full origin-left rounded-full transition-transform duration-1000 ease-linear ${urgencyColor}`}
          style={{ transform: `scaleX(${Math.max(0.01, parts.ratio)})` }}
        />
      </div>
      <p className="text-xs text-[#5B6862]">
        Valid for 24 hours from issuance to complete registration.
      </p>
      <span className="sr-only">
        Registration remains available for {parts.hours} hours and {parts.minutes} minutes.
      </span>
    </div>
  );
}
