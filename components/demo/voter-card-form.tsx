"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { LoaderCircle, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import nigeriaGeography from "@/data/nigeria-states-lgas.json";
import { PhotoSelector } from "@/components/demo/voter-card-photo/photo-selector";
import { VoterCardActions } from "@/components/demo/voter-card/voter-card-actions";
import { VoterCardPreview } from "@/components/demo/voter-card/voter-card-preview";
import { VoterCardReveal } from "@/components/demo/voter-card/voter-card-reveal";
import styles from "@/components/demo/voter-card/voter-card.module.css";
import { decodeObjectUrl } from "@/components/demo/voter-card-photo/image-processing";
import {
  clearIssuedVoterCardLocalData,
  getIssuedVoterCardPhoto,
  getLatestIssuedVoterCardDisplay,
  getVoterCardDraft,
  purgeExpiredLocalVoterCardData,
  removeVoterCardDraft,
  saveIssuedVoterCardLocally,
  saveVoterCardDraft,
  type StoredVoterCardDisplay,
} from "@/lib/demo/voter-card-local-db";
import {
  clearDemoVoterCard,
  demoVoterCardIsExpired,
  readDemoVoterCard,
  storeDemoVoterCard,
} from "@/lib/demo/voter-card-session";
import {
  isDemoVoterCard,
  restoredDemoVoterCard,
  toDemoVoterCardDisplay,
  type DemoVoterCard,
  type VoterCardFormValues,
  type VoterCardInteractionState,
} from "@/lib/demo/voter-card-types";

const geographyOptions = Object.entries(nigeriaGeography as Record<string, string[]>).map(([state, councils]) => ({ state: state === "Federal Capital Territory" ? "FCT" : state, councils: councils.map((council) => state === "Federal Capital Territory" && council === "Municipal" ? "Abuja Municipal" : council) }));
const namePattern = /^[\p{L}]+(?:[ '-][\p{L}]+)*$/u;
const initialForm: VoterCardFormValues = {
  firstName: "",
  middleName: "",
  surname: "",
};
const REVEAL_DURATION_MS = 2400;
const REDUCED_REVEAL_DURATION_MS = 180;

type LocalPhoto = { blob: Blob; url: string };

function validate(values: VoterCardFormValues) {
  const errors: Partial<Record<keyof VoterCardFormValues, string>> = {};
  if (!namePattern.test(values.firstName.trim())) {
    errors.firstName = "Enter a valid first name.";
  }
  if (values.middleName.trim() && !namePattern.test(values.middleName.trim())) {
    errors.middleName = "Enter a valid middle name or leave this blank.";
  }
  if (!namePattern.test(values.surname.trim())) {
    errors.surname = "Enter a valid surname.";
  }
  return errors;
}

const fields: Array<{
  name: keyof VoterCardFormValues;
  label: string;
  optional?: boolean;
  placeholder: string;
  autoComplete: string;
}> = [
  {
    name: "firstName",
    label: "First name",
    placeholder: "e.g. Adaeze",
    autoComplete: "given-name",
  },
  {
    name: "middleName",
    label: "Middle name",
    optional: true,
    placeholder: "e.g. Chidinma",
    autoComplete: "additional-name",
  },
  {
    name: "surname",
    label: "Surname",
    placeholder: "e.g. Okafor",
    autoComplete: "family-name",
  },
];

export function VoterCardForm() {
  const reduceMotion = useReducedMotion();
  const [form, setForm] = useState(initialForm);
  const [selectedState, setSelectedState] = useState(geographyOptions[0].state);
  const [selectedLga, setSelectedLga] = useState(geographyOptions[0].councils[0]);
  const [photo, setPhoto] = useState<LocalPhoto | null>(null);
  const [card, setCard] = useState<DemoVoterCard | null>(null);
  const [pendingRestore, setPendingRestore] =
    useState<StoredVoterCardDisplay | null>(null);
  const [state, setState] = useState<VoterCardInteractionState>("idle");
  const [errors, setErrors] = useState<
    Partial<Record<keyof VoterCardFormValues, string>>
  >({});
  const [requestError, setRequestError] = useState("");
  const [storageWarning, setStorageWarning] = useState("");
  const [restorationComplete, setRestorationComplete] = useState(false);
  const [replayId, setReplayId] = useState(0);

  const presentationRef = useRef<HTMLElement>(null);
  const issuedHeadingRef = useRef<HTMLHeadingElement>(null);
  const settleTimer = useRef<number | undefined>(undefined);
  const draftTimer = useRef<number | undefined>(undefined);
  const photoRef = useRef<LocalPhoto | null>(null);

  const previewName = useMemo(
    () =>
      [form.firstName, form.middleName, form.surname]
        .map((value) => value.trim())
        .filter(Boolean)
        .join(" "),
    [form],
  );

  const replacePhoto = useCallback((blob?: Blob) => {
    if (photoRef.current) URL.revokeObjectURL(photoRef.current.url);
    const next = blob ? { blob, url: URL.createObjectURL(blob) } : null;
    photoRef.current = next;
    setPhoto(next);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const restore = async () => {
      try {
        await purgeExpiredLocalVoterCardData();
        const sessionCard = readDemoVoterCard();
        if (sessionCard) {
          if (cancelled) return;
          setCard(sessionCard);
          setForm({
            firstName: sessionCard.firstName,
            middleName: sessionCard.middleName ?? "",
            surname: sessionCard.surname,
          });
          if (demoVoterCardIsExpired(sessionCard)) {
            clearDemoVoterCard(sessionCard.voterId);
            await clearIssuedVoterCardLocalData(sessionCard.voterId);
            setState("expired");
          } else {
            const storedPhoto = await getIssuedVoterCardPhoto(
              sessionCard.voterId,
            );
            if (!cancelled && storedPhoto) replacePhoto(storedPhoto);
            setState("issued");
          }
          return;
        }

        const savedDisplay = await getLatestIssuedVoterCardDisplay();
        if (savedDisplay) {
          if (!cancelled) setPendingRestore(savedDisplay);
          return;
        }

        const draft = await getVoterCardDraft();
        if (draft && !cancelled) {
          setForm({
            firstName: draft.firstName,
            middleName: draft.middleName,
            surname: draft.surname,
          });
          if (draft.photo) replacePhoto(draft.photo);
        }
      } catch {
        if (!cancelled) {
          setStorageWarning(
            "Local draft and portrait restoration are unavailable in this browser. You can still generate a card without a portrait.",
          );
        }
      } finally {
        if (!cancelled) setRestorationComplete(true);
      }
    };
    void restore();
    return () => {
      cancelled = true;
    };
  }, [replacePhoto]);

  useEffect(
    () => () => {
      window.clearTimeout(settleTimer.current);
      window.clearTimeout(draftTimer.current);
      if (photoRef.current) URL.revokeObjectURL(photoRef.current.url);
    },
    [],
  );

  const expireCard = useCallback(() => {
    setState("expired");
    setStorageWarning("");
    if (card) {
      clearDemoVoterCard(card.voterId);
      void clearIssuedVoterCardLocalData(card.voterId).catch(() => undefined);
    }
    replacePhoto();
  }, [card, replacePhoto]);

  function scheduleDraftSave(
    values: VoterCardFormValues,
    currentPhoto = photoRef.current?.blob,
  ) {
    if (!restorationComplete || card || pendingRestore) return;
    window.clearTimeout(draftTimer.current);
    draftTimer.current = window.setTimeout(() => {
      const hasValues = Object.values(values).some((value) => value.trim());
      if (!hasValues && !currentPhoto) {
        void removeVoterCardDraft().catch(() => undefined);
        return;
      }
      void saveVoterCardDraft(values, currentPhoto).catch(() => {
        setStorageWarning(
          "Your details could not be saved for restoration, but you can continue in this tab.",
        );
      });
    }, 500);
  }

  function beginReveal(issuedCard: DemoVoterCard, focusOnArrival = true) {
    setCard(issuedCard);
    setReplayId((value) => value + 1);
    setState("revealing");
    window.clearTimeout(settleTimer.current);
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (window.innerWidth < 1024) {
      window.setTimeout(
        () =>
          presentationRef.current?.scrollIntoView({
            behavior: reduced ? "auto" : "smooth",
            block: "start",
          }),
        60,
      );
    }

    settleTimer.current = window.setTimeout(
      () => {
        setState("issued");
        if (focusOnArrival) {
          window.setTimeout(() => {
            issuedHeadingRef.current?.focus({ preventScroll: true });
          }, 80);
        }
      },
      reduced ? REDUCED_REVEAL_DURATION_MS : REVEAL_DURATION_MS,
    );
  }

  async function issue(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "submitting" || state === "revealing") return;
    const nextErrors = validate(form);
    setErrors(nextErrors);
    setRequestError("");
    setStorageWarning("");
    if (Object.keys(nextErrors).length) {
      setState("error");
      return;
    }

    setState("submitting");
    try {
      const response = await fetch("/api/demo/voter-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: selectedState, lga: selectedLga }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          result &&
          typeof result === "object" &&
          "message" in result &&
          typeof result.message === "string"
            ? result.message
            : "The card could not be issued. Please try again.";
        throw new Error(message);
      }
      const serverCard =
        result && typeof result === "object" && "card" in result
          ? result.card
          : null;
      const issuedCard = serverCard && typeof serverCard === "object"
        ? { ...serverCard, claimToken: "", firstName: form.firstName.trim(), middleName: form.middleName.trim(), surname: form.surname.trim(), fullName: [form.firstName, form.middleName, form.surname].map((part) => part.trim()).filter(Boolean).join(" ") }
        : null;
      if (!isDemoVoterCard(issuedCard)) {
        throw new Error(
          "The server returned an incomplete card. Please try again.",
        );
      }

      const sessionStored = storeDemoVoterCard(issuedCard);
      try {
        await saveIssuedVoterCardLocally(
          toDemoVoterCardDisplay(issuedCard),
          photoRef.current?.blob,
        );
      } catch {
        setStorageWarning(
          "Your card was issued, but this browser could not save it for restoration. Keep this tab open; you can still continue while it remains available.",
        );
      }
      if (!sessionStored) {
        setStorageWarning(
          "Your card was issued, but the local card display could not be saved. Keep this tab open; you can still continue while it remains available.",
        );
      }
      if (photoRef.current) {
        try {
          await decodeObjectUrl(photoRef.current.url);
        } catch {
          setStorageWarning(
            "Your card was issued, but its local portrait could not be decoded. The server record is unaffected.",
          );
        }
      }
      beginReveal(issuedCard, true);
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "The card could not be issued.",
      );
      setState("error");
    }
  }

  function replay() {
    if (!card || state === "revealing") return;
    beginReveal(card, false);
  }

  async function restoreIssuedCard() {
    if (!pendingRestore) return;
    try {
      const storedPhoto = await getIssuedVoterCardPhoto(pendingRestore.voterId);
      if (storedPhoto) replacePhoto(storedPhoto);
      const restored = restoredDemoVoterCard(pendingRestore);
      setCard(restored);
      setForm({
        firstName: restored.firstName,
        middleName: restored.middleName ?? "",
        surname: restored.surname,
      });
      setPendingRestore(null);
      setState("issued");
    } catch {
      setStorageWarning(
        "The saved card could not be restored from this device.",
      );
    }
  }

  async function removePendingRestore() {
    if (!pendingRestore) return;
    await clearIssuedVoterCardLocalData(pendingRestore.voterId).catch(
      () => undefined,
    );
    setPendingRestore(null);
  }

  async function clearDraft() {
    window.clearTimeout(draftTimer.current);
    await removeVoterCardDraft().catch(() => undefined);
    replacePhoto();
    setForm(initialForm);
    setErrors({});
    setStorageWarning("");
  }

  async function clearIssuedDetails() {
    if (!card) return;
    clearDemoVoterCard(card.voterId);
    await clearIssuedVoterCardLocalData(card.voterId).catch(() => undefined);
    replacePhoto();
    setCard(null);
    setForm(initialForm);
    setState("idle");
  }

  async function generateAnother() {
    if (card) {
      clearDemoVoterCard(card.voterId);
      await clearIssuedVoterCardLocalData(card.voterId).catch(() => undefined);
    }
    replacePhoto();
    setCard(null);
    setForm(initialForm);
    setErrors({});
    setRequestError("");
    setState("idle");
  }

  const isBusy = state === "submitting" || state === "revealing";
  const hasIssuedCard = Boolean(card || pendingRestore);
  const hasDraftDetails = Boolean(
    photo || Object.values(form).some((value) => value.trim()),
  );

  // Split-screen: mobile intro renders compactly above the deep forest stage
  const introBlock = (
    <div>
      <p className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#14694C]">
        <span className="h-[1px] w-5 bg-[#C4AE7B]" aria-hidden="true" />
        Academic simulation
      </p>
      <h1
        className={`${styles.serif} mt-3 text-[clamp(2.2rem,3.6vw,3.2rem)] font-medium leading-[1.03] tracking-[-0.028em] text-[#15201C]`}
      >
        Your identity.
        <br />
        Your voice.
      </h1>
      <p className="mt-3.5 max-w-[36ch] text-[15px] leading-[1.58] text-[#46554E]">
        Create your digital voter card to participate in the electoral simulation.
      </p>
    </div>
  );

  return (
    <div className={`${styles.shell} ${hasIssuedCard ? styles.shellIssued : ""}`}>
      {/* Single semantic intro header: sits above stage on mobile, top-left on desktop */}
      {!hasIssuedCard ? (
        <div
          className={`${styles.introSlot} ${state === "revealing" ? styles.formReceded : ""}`}
        >
          <div className={styles.introInner}>{introBlock}</div>
        </div>
      ) : null}

      {/* LEFT PANEL (42% desktop) â€” Warm Ivory identity creation & issued confirmation */}
      <div
        className={`${styles.formColumn} ${hasIssuedCard ? styles.formColumnIssued : ""} ${state === "revealing" ? styles.formReceded : ""}`}
      >
        <div className={styles.formColumnInner}>
          <AnimatePresence mode="sync" initial={false}>
            {pendingRestore ? (
              <motion.div
                key="restore"
                className="space-y-6"
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                <div>
                  <p className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#14694C]">
                    <span className="h-[1px] w-5 bg-[#C4AE7B]" aria-hidden="true" />
                    Saved on this browser
                  </p>
                  <h1
                    className={`${styles.serif} mt-3 text-[clamp(2rem,3.2vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.025em] text-[#15201C]`}
                  >
                    A previous card is available.
                  </h1>
                  <p className="mt-3.5 text-[15px] leading-[1.6] text-[#46554E]">
                    Restore it to view the locally stored portrait and remaining activation time. The server session remains authoritative for access.
                  </p>
                </div>

                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    className="inline-flex min-h-12 w-full items-center justify-center rounded-md bg-[#14694C] px-6 text-[15px] font-medium text-white transition-all hover:bg-[#0F553D] active:scale-[0.99]"
                    onClick={() => void restoreIssuedCard()}
                  >
                    Restore saved card
                  </button>
                  <button
                    type="button"
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-md border border-[#15201C]/18 bg-white px-5 text-sm font-medium text-[#3D4C45] transition-colors hover:border-[#15201C]/35 hover:text-[#15201C]"
                    onClick={() => void removePendingRestore()}
                  >
                    Remove and start fresh
                  </button>
                </div>
              </motion.div>
            ) : card && state !== "revealing" ? (
              <VoterCardActions
                key="issued"
                card={card}
                expired={state === "expired"}
                onExpire={expireCard}
                onGenerateAnother={() => void generateAnother()}
                onRemoveLocalDetails={() => void clearIssuedDetails()}
                headingRef={issuedHeadingRef}
              />
            ) : card && state === "revealing" ? (
              <motion.div
                key="revealing-left"
                className="space-y-4 py-6"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <p className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#14694C]">
                  <span className="h-[1px] w-5 bg-[#C4AE7B]" aria-hidden="true" />
                  Issuing credential
                </p>
                <h2
                  className={`${styles.serif} text-[clamp(2rem,3.2vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.025em] text-[#15201C]`}
                >
                  Preparing your cardâ€¦
                </h2>
                <p className="max-w-[36ch] text-[15px] leading-[1.6] text-[#46554E]">
                  Your simulation voter ID has been generated on the server.
                </p>
              </motion.div>
            ) : (
              <motion.form
                key="create"
                className="space-y-6"
                onSubmit={issue}
                noValidate
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="space-y-4">
                  <PhotoSelector
                    photoUrl={photo?.url ?? ""}
                    disabled={!restorationComplete || isBusy || hasIssuedCard}
                    onConfirm={(blob) => {
                      replacePhoto(blob);
                      void saveVoterCardDraft(form, blob).catch(() =>
                        setStorageWarning(
                          "The photograph is ready in this tab, but could not be saved for restoration.",
                        ),
                      );
                    }}
                    onRemove={() => {
                      replacePhoto();
                      void saveVoterCardDraft(form, undefined).catch(
                        () => undefined,
                      );
                    }}
                  />

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-1.5 text-[13px] font-medium text-[#15201C]">State
                      <select className="h-11 rounded-md border border-[#15201C]/18 bg-white px-3 text-[15px]" value={selectedState} onChange={(event) => { const nextState = event.target.value; const next = geographyOptions.find((item) => item.state === nextState)!; setSelectedState(nextState); setSelectedLga(next.councils[0]); }} disabled={isBusy}>
                        {geographyOptions.map((item) => <option key={item.state} value={item.state}>{item.state}</option>)}
                      </select>
                    </label>
                    <label className="grid gap-1.5 text-[13px] font-medium text-[#15201C]">Local government
                      <select className="h-11 rounded-md border border-[#15201C]/18 bg-white px-3 text-[15px]" value={selectedLga} onChange={(event) => setSelectedLga(event.target.value)} disabled={isBusy}>
                        {geographyOptions.find((item) => item.state === selectedState)?.councils.map((council) => <option key={council} value={council}>{council}</option>)}
                      </select>
                    </label>
                  </div>

                  <button type="button" className="w-full rounded-md border border-[#14694C]/30 bg-[#F1F8F5] px-4 py-3 text-sm font-medium text-[#14694C]" onClick={() => { const firstNames = ["Osasere", "Amara", "Tobi", "Zainab", "Chidi", "Amina"]; const surnames = ["Edobor", "Okafor", "Balogun", "Bello", "Eze", "Lawal"]; const next = { firstName: firstNames[Math.floor(Math.random() * firstNames.length)], middleName: "", surname: surnames[Math.floor(Math.random() * surnames.length)] }; setForm(next); scheduleDraftSave(next); setErrors({}); }}>Generate a random fictional identity</button>

                  <div className="grid gap-3.5 pt-1">
                    {fields.map(({ name, label, optional, placeholder, autoComplete }) => {
                      const error = errors[name];
                      return (
                        <div className="grid gap-1.5" key={name}>
                          <label
                            htmlFor={`card-${name}`}
                            className="flex items-baseline justify-between text-[13px] font-medium text-[#15201C]"
                          >
                            <span>{label}</span>
                            {optional ? (
                              <span className="text-[12px] font-normal text-[#637069]">
                                Optional
                              </span>
                            ) : null}
                          </label>
                          <input
                            id={`card-${name}`}
                            className="h-11 w-full rounded-md border border-[#15201C]/18 bg-white px-3.5 text-[15px] text-[#15201C] placeholder:text-[#8E9A94] outline-none transition-[border-color,box-shadow] duration-150 hover:border-[#15201C]/32 focus:border-[#14694C] focus:ring-[3px] focus:ring-[#14694C]/14 aria-invalid:border-[#9e3f2d] aria-invalid:focus:ring-[#9e3f2d]/14 disabled:bg-[#EFEEE8] disabled:text-[#6B7872]"
                            placeholder={placeholder}
                            value={form[name]}
                            onChange={(event) => {
                              const next = { ...form, [name]: event.target.value };
                              setForm(next);
                              scheduleDraftSave(next);
                              if (errors[name]) {
                                setErrors((current) => ({
                                  ...current,
                                  [name]: undefined,
                                }));
                              }
                            }}
                            required={!optional}
                            autoComplete={autoComplete}
                            maxLength={80}
                            aria-invalid={Boolean(error)}
                            aria-describedby={
                              error ? `card-${name}-error` : undefined
                            }
                            disabled={
                              !restorationComplete || isBusy || hasIssuedCard
                            }
                          />
                          {error ? (
                            <p
                              id={`card-${name}-error`}
                              className="text-xs font-medium text-[#9e3f2d]"
                            >
                              {error}
                            </p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {requestError ? (
                  <p
                    role="alert"
                    className="rounded-md border border-[#9e3f2d]/25 bg-[#FBF3F1] px-3.5 py-2.5 text-[13px] leading-5 text-[#7A2D20]"
                  >
                    {requestError}
                  </p>
                ) : null}

                <div className="space-y-3 pt-1">
                  <button
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-[#14694C] px-6 text-[15px] font-medium text-white shadow-[0_1px_2px_rgba(9,45,35,0.18)] transition-all duration-150 hover:bg-[#0F553D] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={!restorationComplete || isBusy || hasIssuedCard}
                  >
                    {state === "submitting" ? (
                      <>
                        <LoaderCircle
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Issuing your cardâ€¦</span>
                      </>
                    ) : !restorationComplete ? (
                      "Restoring draftâ€¦"
                    ) : (
                      "Generate voter card"
                    )}
                  </button>

                  <p className="text-[12px] leading-5 text-[#5D6B64]">
                    Names and portraits stay in local browser storage. The server receives only the selected simulation jurisdiction.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#15201C]/10 pt-4 text-[13px]">
                  <Link
                    href="/register"
                    className="font-medium text-[#14694C] underline decoration-[#14694C]/35 underline-offset-4 transition-colors hover:text-[#0B4632] hover:decoration-[#0B4632]"
                  >
                    Continue simulation
                  </Link>

                  {hasDraftDetails && !hasIssuedCard ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#5D6B64] transition-colors hover:text-[#15201C]"
                      onClick={() => void clearDraft()}
                    >
                      <RotateCcw className="size-3" aria-hidden="true" />
                      Clear draft
                    </button>
                  ) : null}
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {storageWarning ? (
            <p
              role="status"
              className="mt-5 rounded-md border border-[#C4AE7B]/60 bg-[#FAF6EC] px-3.5 py-2.5 text-[12px] leading-5 text-[#4A3F25]"
            >
              {storageWarning}
            </p>
          ) : null}
        </div>
      </div>

      {/* RIGHT PANEL (58% desktop) â€” Deep Forest cinematic presentation stage */}
      <section
        ref={presentationRef}
        className={`${styles.stageColumn} ${hasIssuedCard ? styles.stageColumnIssued : ""} ${state === "revealing" || state === "submitting" ? styles.stageFocused : ""}`}
        aria-label="Voter card presentation"
      >
        <div className={styles.stageBackdrop} aria-hidden="true" />
        <div className={styles.stageSpotlight} aria-hidden="true" />
        <div className={styles.stagePattern} aria-hidden="true" />
        <div className={styles.stageGrain} aria-hidden="true" />

        <div className={styles.stageFrame} aria-hidden="true">
          <span className={styles.stageCornerTL} />
          <span className={styles.stageCornerTR} />
          <span className={styles.stageCornerBL} />
          <span className={styles.stageCornerBR} />
        </div>

        <div className={styles.stageTopMeta} aria-hidden="true">
          <span>Digital Civic Identity</span>
          <span>ISO ID-1 Â· 1.586:1</span>
        </div>

        <div className={styles.stageContent}>
          {card ? (
            <VoterCardReveal
              key={replayId}
              card={card}
              photoUrl={photo?.url}
              revealing={state === "revealing"}
              replayId={replayId}
              expired={state === "expired"}
              onReplay={replay}
            />
          ) : (
            <VoterCardPreview
              fullName={previewName}
              photoUrl={photo?.url}
              subdued={state === "submitting"}
              savedNotice={Boolean(pendingRestore)}
            />
          )}
        </div>

        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {state === "submitting"
            ? "Issuing your voter card. Your portrait remains on this device."
            : state === "revealing"
              ? "Your voter card was issued successfully."
              : state === "expired"
                ? "This voter card has expired."
                : ""}
        </div>
      </section>
    </div>
  );
}
