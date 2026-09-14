"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
export function PublishButton({
  raceId,
  disabled,
}: {
  raceId: string;
  disabled: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();
  return (
    <div>
      <Button
        disabled={disabled || busy}
        onClick={async () => {
          if (
            !window.confirm(
              "Publish this race's candidate totals to the public?",
            )
          )
            return;
          setBusy(true);
          setMessage("");
          try {
            const response = await fetch(
              "/api/admin/races/" + raceId + "/publish",
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
              },
            );
            const result = await response.json();
            setMessage(response.ok ? "Results published." : result.message);
            if (response.ok) router.refresh();
          } catch {
            setMessage(
              "Publication could not be confirmed. Refresh before retrying.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Publishing..." : "Publish results"}
      </Button>
      {message && (
        <p role="status" className="mt-2 text-sm">
          {message}
        </p>
      )}
    </div>
  );
}
