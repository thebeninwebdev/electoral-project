"use client";

import { useEffect, useState } from "react";

export function ElectionCountdown({ endsAt }: { endsAt: string }) {
  const [remaining, setRemaining] = useState("");
  useEffect(() => {
    const update = () => {
      const milliseconds = new Date(endsAt).getTime() - Date.now();
      if (milliseconds <= 0) return setRemaining("Voting closed");
      const totalMinutes = Math.floor(milliseconds / 60000);
      const days = Math.floor(totalMinutes / 1440);
      const hours = Math.floor((totalMinutes % 1440) / 60);
      const minutes = totalMinutes % 60;
      setRemaining(`${days ? `${days}d ` : ""}${hours}h ${minutes}m remaining`);
    };
    update();
    const timer = window.setInterval(update, 30000);
    return () => window.clearInterval(timer);
  }, [endsAt]);
  return <span aria-live="polite">{remaining}</span>;
}
