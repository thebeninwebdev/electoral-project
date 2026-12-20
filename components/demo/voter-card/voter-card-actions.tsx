"use client";

import Link from "next/link";
import { Check, Copy, Download, Eye, EyeOff, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { DemoVoterCard } from "@/lib/demo/voter-card-types";
import { VoterCardCountdown } from "./voter-card-countdown";

type Props = {
  card: DemoVoterCard;
  expired: boolean;
  onExpire: () => void;
  onReplay: () => void;
  onGenerateAnother: () => void;
  onRemoveLocalDetails: () => void;
};

export function VoterCardActions({ card, expired, onExpire, onReplay, onGenerateAnother, onRemoveLocalDetails }: Props) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [showCredential, setShowCredential] = useState(false);
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const hasCredential = card.claimToken.length >= 32;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copyVoterId() {
    try {
      await navigator.clipboard.writeText(card.voterId);
      setCopyError(false);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopyError(true);
    }
  }

  function downloadActivationDetails() {
    if (!hasCredential) return;
    const contents = [
      "Nigerian Electoral Simulation — private activation details",
      "Academic replica only",
      "",
      `Voter ID: ${card.voterId}`,
      `Registered name: ${card.fullName}`,
      `Private activation credential: ${card.claimToken}`,
      `Registration deadline: ${card.expiresAt}`,
      "",
      "Keep this file private. The credential is required to activate this fictional voter record.",
    ].join("\n");
    const url = URL.createObjectURL(new Blob([contents], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${card.voterId}-activation-details.txt`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <div className="mt-5 border-t border-slate-200 pt-5">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className={`text-sm font-bold uppercase tracking-[0.12em] ${expired ? "text-red-700" : "text-emerald-800"}`}>
            {expired ? "Expired" : "Your voter card is ready"}
          </p>
          <p className="mt-2 max-w-lg text-sm leading-6 text-slate-600">
            {expired
              ? "This unactivated card can no longer be used. Generate a new credential to continue."
              : "Use your voter card to activate your account and explore the electoral simulation."}
          </p>
        </div>
        {!expired ? <VoterCardCountdown expiresAt={card.expiresAt} onExpire={onExpire} /> : null}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <code className="min-w-0 break-all rounded border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800">{card.voterId}</code>
        <button type="button" className="portal-secondary gap-2" onClick={copyVoterId}>
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          {copied ? "Copied" : "Copy voter ID"}
        </button>
        <span className="sr-only" aria-live="polite">{copied ? "Voter ID copied." : copyError ? "Copy failed. Select the voter ID manually." : ""}</span>
      </div>
      {copyError ? <p role="alert" className="mt-2 text-sm text-red-700">Copying was blocked. Select the voter ID above and copy it manually.</p> : null}

      {!expired && hasCredential ? (
        <details className="mt-5 max-w-xl text-sm text-slate-600">
          <summary className="font-semibold text-slate-800">Private activation credential</summary>
          <p className="mt-2 leading-6">It is retained only in this browser tab. Download the private details if you may close the browser before registration.</p>
          <div className="mt-2 flex items-center gap-2">
            <input readOnly type={showCredential ? "text" : "password"} value={card.claimToken} className="h-11 min-w-0 flex-1 rounded border border-slate-300 bg-white px-3 font-mono text-xs" aria-label="Private activation credential" />
            <button type="button" className="portal-secondary px-3" onClick={() => setShowCredential((value) => !value)} aria-label={showCredential ? "Hide private activation credential" : "Show private activation credential"}>
              {showCredential ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
          </div>
          <button type="button" className="portal-secondary mt-3 gap-2" onClick={downloadActivationDetails}><Download className="size-4" aria-hidden="true" /> Download private activation details</button>
        </details>
      ) : null}

      {!expired && !hasCredential ? (
        <div className="mt-5 max-w-xl rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950" role="status">
          This visual card was restored from this device, but its private activation credential was not persisted. Enter the credential from the private file you saved at issuance. Verification cannot be bypassed.
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-3">
        {expired ? (
          <button type="button" className="portal-button" onClick={onGenerateAnother}>Generate New Voter Card</button>
        ) : (
          <Link href="/register" className="portal-button">Continue to Registration</Link>
        )}
        {!expired ? <button type="button" className="portal-secondary gap-2" onClick={onReplay}><RotateCcw className="size-4" aria-hidden="true" /> Replay animation</button> : null}
      </div>

      <div className="mt-6 border-t border-slate-200 pt-5">
        {!confirmRemoval ? (
          <button type="button" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-600 underline" onClick={() => setConfirmRemoval(true)}><Trash2 className="size-4" aria-hidden="true" /> Remove my details from this device</button>
        ) : (
          <div className="max-w-xl rounded border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            <p className="leading-6">This removes the local portrait, saved display card and browser-tab handoff. It does not delete the server-issued voter record.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="portal-secondary border-red-700 px-3" onClick={onRemoveLocalDetails}>Remove local details</button>
              <button type="button" className="portal-secondary px-3" onClick={() => setConfirmRemoval(false)}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
