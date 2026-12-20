"use client";

import { useEffect } from "react";
import { purgeExpiredLocalVoterCardData } from "@/lib/demo/voter-card-local-db";

export function LocalVoterCardMaintenance() {
  useEffect(() => {
    const purge = () => {
      void purgeExpiredLocalVoterCardData().catch(() => undefined);
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") purge();
    };
    purge();
    window.addEventListener("focus", purge);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("focus", purge);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);
  return null;
}
