"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  Eye,
  EyeOff,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { DemoVoterCard } from "@/lib/demo/voter-card-types";
import { VoterCardCountdown } from "./voter-card-countdown";
import styles from "./voter-card.module.css";

type Props = {
  card: DemoVoterCard;
  expired: boolean;
  onExpire: () => void;
  onGenerateAnother: () => void;
  onRemoveLocalDetails: () => void;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
};

export function VoterCardActions({
  card,
  expired,
  onExpire,
  onGenerateAnother,
  onRemoveLocalDetails,
  headingRef,
}: Props) {
  const reduceMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [showCredential, setShowCredential] = useState(false);
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const hasCredential = (card.claimToken?.length ?? 0) >= 32;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copyVoterId() {
    try {
      await navigator.clipboard.writeText(card.voterId);
      setCopyError(false);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError(true);
    }
  }

  function downloadActivationDetails() {
    if (!hasCredential) return;
    const contents = [
      "Nigerian Electoral Simulation â€” private activation details",
      "Academic simulation only â€” not a valid ID",
      "",
      `Voter ID: ${card.voterId}`,
      `Registered name: ${card.fullName}`,
      `Private activation credential: ${card.claimToken ?? ""}`,
      `Registration deadline: ${card.expiresAt}`,
      "",
      "Keep this file private. The credential is required to activate this fictional voter record.",
    ].join("\n");
    const url = URL.createObjectURL(
      new Blob([contents], { type: "text/plain;charset=utf-8" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${card.voterId}-activation-details.txt`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <motion.div
      className="space-y-7"
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Status eyebrow + editorial heading */}
      <div>
        <div className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em]">
          <span
            className={`size-1.5 rounded-full ${expired ? "bg-[#9e3f2d]" : "bg-[#14694C]"}`}
            aria-hidden="true"
          />
          <span className={expired ? "text-[#8e3625]" : "text-[#14694C]"}>
            {expired ? "Credential expired" : "Credential issued"}
          </span>
        </div>

        <h1
          ref={headingRef}
          tabIndex={-1}
          className={`${styles.serif} mt-3.5 text-[clamp(2.1rem,3.4vw,2.9rem)] font-medium leading-[1.06] tracking-[-0.025em] text-[#15201C] outline-none`}
        >
          {expired ? "This card has expired." : "Your identity is ready."}
        </h1>

        <p className="mt-3.5 max-w-[40ch] text-[15px] leading-[1.6] text-[#46554E]">
          {expired
            ? "The 24-hour activation period has passed. Generate a new simulation card to continue."
            : "Your demo voter card has been created. Use it to register and participate in the electoral simulation."}
        </p>
      </div>

      {/* Prominent Voter ID + copy control */}
      <div className="border-y border-[#15201C]/12 py-5">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#526059]">
          Simulation voter ID
        </span>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
          <code
            className={`${styles.mono} min-w-0 break-all text-[17px] font-semibold tracking-[0.04em] text-[#15201C] sm:text-[18px]`}
          >
            {card.voterId}
          </code>
          <button
            type="button"
            onClick={copyVoterId}
            className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md border px-3.5 text-[13px] font-medium transition-all duration-150 active:scale-[0.98] ${
              copied
                ? "border-[#14694C] bg-[#14694C]/10 text-[#0F523B]"
                : "border-[#15201C]/18 bg-white text-[#15201C] hover:border-[#15201C]/35"
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              {copied ? (
                <motion.span
                  key="check"
                  initial={reduceMotion ? false : { scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={reduceMotion ? undefined : { scale: 0.7, opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="inline-flex items-center gap-1.5"
                >
                  <Check className="size-3.5 text-[#14694C]" aria-hidden="true" />
                  Copied
                </motion.span>
              ) : (
                <motion.span
                  key="copy"
                  initial={reduceMotion ? false : { scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={reduceMotion ? undefined : { scale: 0.85, opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="inline-flex items-center gap-1.5"
                >
                  <Copy className="size-3.5 text-[#46554E]" aria-hidden="true" />
                  Copy ID
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
        <span className="sr-only" aria-live="polite">
          {copied
            ? "Voter ID copied to clipboard."
            : copyError
              ? "Copy failed. Select the voter ID manually."
              : ""}
        </span>
        {copyError ? (
          <p role="alert" className="mt-2 text-xs text-[#9e3f2d]">
            Clipboard access was blocked. Select the voter ID above and copy it manually.
          </p>
        ) : null}
      </div>

      {/* Restrained 24-hour expiration countdown */}
      {!expired ? (
        <VoterCardCountdown expiresAt={card.expiresAt} onExpire={onExpire} />
      ) : null}

      {/* Primary CTA */}
      <div className="pt-1">
        {expired ? (
          <button
            type="button"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-[#14694C] px-6 text-[15px] font-medium text-white transition-all duration-150 hover:bg-[#0F553D] active:scale-[0.99]"
            onClick={onGenerateAnother}
          >
            Generate new voter card
          </button>
        ) : (
          <Link
            href="/register"
            className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-[#14694C] px-6 text-[15px] font-medium text-white shadow-[0_1px_2px_rgba(9,45,35,0.18)] transition-all duration-150 hover:bg-[#0F553D] active:scale-[0.99]"
          >
            <span>Continue to registration</span>
            <ArrowRight
              className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        )}
      </div>

      {/* Collapsed private recovery file option â€” credential NEVER exposed by default */}
      {!expired && hasCredential ? (
        <details className="group border-t border-[#15201C]/10 pt-4 text-[13px] text-[#4B5A53]">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-1 font-medium text-[#2A3832] transition-colors hover:text-[#15201C] [&::-webkit-details-marker]:hidden">
            <span>Save private recovery file</span>
            <ChevronDown
              className="size-4 text-[#5B6862] transition-transform duration-200 group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="mt-3 space-y-3 pb-1">
            <p className="leading-5 text-[#526059]">
              Your registration handoff is kept automatically in this browser tab.
              Download a recovery file only if you plan to close the tab before registering.
            </p>
            <button
              type="button"
              onClick={downloadActivationDetails}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#15201C]/18 bg-white px-3.5 text-[13px] font-medium text-[#15201C] transition-colors hover:border-[#15201C]/35"
            >
              <Download className="size-3.5 text-[#14694C]" aria-hidden="true" />
              Download recovery details
            </button>
            <div className="flex items-center gap-2">
              <input
                readOnly
                type={showCredential ? "text" : "password"}
                value={card.claimToken ?? ""}
                className={`${styles.mono} h-10 min-w-0 flex-1 rounded-md border border-[#15201C]/15 bg-white px-3 text-xs text-[#15201C]`}
                aria-label="Private activation credential"
              />
              <button
                type="button"
                className="grid size-10 shrink-0 place-items-center rounded-md border border-[#15201C]/15 bg-white text-[#46554E] transition-colors hover:border-[#15201C]/35 hover:text-[#15201C]"
                onClick={() => setShowCredential((value) => !value)}
                aria-label={
                  showCredential
                    ? "Hide private activation credential"
                    : "Show private activation credential"
                }
              >
                {showCredential ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </details>
      ) : null}

      {!expired && !hasCredential ? (
        <div
          role="status"
          className="rounded-md border border-[#C4AE7B]/60 bg-[#FAF6EC] px-4 py-3 text-[13px] leading-5 text-[#4A3F25]"
        >
          This card preview was restored from local storage. To activate it,
          enter the recovery credential from the file saved at issuance.
        </div>
      ) : null}

      {/* Quiet removal control */}
      <div className="border-t border-[#15201C]/10 pt-4">
        {!confirmRemoval ? (
          <button
            type="button"
            className="inline-flex min-h-9 items-center gap-2 text-[13px] font-medium text-[#5B6862] transition-colors hover:text-[#8e3625]"
            onClick={() => setConfirmRemoval(true)}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            Remove card from this device
          </button>
        ) : (
          <div className="space-y-3 rounded-md border border-[#9e3f2d]/25 bg-[#FBF3F1] p-4 text-[13px] text-[#5c251c]">
            <p className="leading-5">
              Clears the local portrait, saved display card, and browser-tab handoff.
              The server-issued simulation record is unchanged.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="inline-flex min-h-9 items-center rounded-md border border-[#9e3f2d]/50 bg-white px-3 text-xs font-semibold text-[#8e3625] transition-colors hover:bg-[#9e3f2d] hover:text-white"
                onClick={onRemoveLocalDetails}
              >
                Remove local data
              </button>
              <button
                type="button"
                className="inline-flex min-h-9 items-center rounded-md border border-[#15201C]/18 bg-white px-3 text-xs font-medium text-[#15201C] transition-colors hover:bg-[#F6F5F0]"
                onClick={() => setConfirmRemoval(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
