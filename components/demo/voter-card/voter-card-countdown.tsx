"use client";

import { useEffect, useRef, useState } from "react";

function remainingParts(expiresAt: string) {
  const remaining = Math.max(0, Date.parse(expiresAt) - Date.now());
  return {
    remaining,
    hours: Math.floor(remaining / 3_600_000),
    minutes: Math.floor((remaining % 3_600_000) / 60_000),
    seconds: Math.floor((remaining % 60_000) / 1_000),
  };
}

export function VoterCardCountdown({ expiresAt, onExpire }: { expiresAt: string; onExpire: () => void }) {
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
  return (
    <div>
      <p className="font-mono text-2xl font-semibold tracking-[0.12em] text-[#064e38] tabular-nums" aria-hidden="true">
        {pad(parts.hours)}:{pad(parts.minutes)}:{pad(parts.seconds)}
      </p>
      <p className="mt-1 text-sm text-slate-600">Time remaining to activate your account</p>
      <span className="sr-only">Registration remains available for {parts.hours} hours and {parts.minutes} minutes.</span>
    </div>
  );
}
