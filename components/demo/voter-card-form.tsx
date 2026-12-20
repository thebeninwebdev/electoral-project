"use client";

import { LoaderCircle, ShieldCheck, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { clearDemoVoterCard, demoVoterCardIsExpired, readDemoVoterCard, storeDemoVoterCard } from "@/lib/demo/voter-card-session";
import {
  isDemoVoterCard,
  restoredDemoVoterCard,
  toDemoVoterCardDisplay,
  type DemoVoterCard,
  type VoterCardFormValues,
  type VoterCardInteractionState,
} from "@/lib/demo/voter-card-types";

const namePattern = /^[\p{L}]+(?:[ '-][\p{L}]+)*$/u;
const initialForm: VoterCardFormValues = { firstName: "", middleName: "", surname: "" };
type LocalPhoto = { blob: Blob; url: string };

function validate(values: VoterCardFormValues) {
  const errors: Partial<Record<keyof VoterCardFormValues, string>> = {};
  if (!namePattern.test(values.firstName.trim())) errors.firstName = "Enter a valid first name.";
  if (values.middleName.trim() && !namePattern.test(values.middleName.trim())) errors.middleName = "Enter a valid middle name or leave this blank.";
  if (!namePattern.test(values.surname.trim())) errors.surname = "Enter a valid surname.";
  return errors;
}

const fields: Array<{ name: keyof VoterCardFormValues; label: string; autoComplete: string }> = [
  { name: "firstName", label: "First name", autoComplete: "given-name" },
  { name: "middleName", label: "Middle name (optional)", autoComplete: "additional-name" },
  { name: "surname", label: "Surname", autoComplete: "family-name" },
];

export function VoterCardForm() {
  const [form, setForm] = useState(initialForm);
  const [photo, setPhoto] = useState<LocalPhoto | null>(null);
  const [card, setCard] = useState<DemoVoterCard | null>(null);
  const [pendingRestore, setPendingRestore] = useState<StoredVoterCardDisplay | null>(null);
  const [state, setState] = useState<VoterCardInteractionState>("idle");
  const [errors, setErrors] = useState<Partial<Record<keyof VoterCardFormValues, string>>>({});
  const [requestError, setRequestError] = useState("");
  const [storageWarning, setStorageWarning] = useState("");
  const [restorationComplete, setRestorationComplete] = useState(false);
  const [replayId, setReplayId] = useState(0);
  const presentationRef = useRef<HTMLElement>(null);
  const settleTimer = useRef<number | undefined>(undefined);
  const draftTimer = useRef<number | undefined>(undefined);
  const photoRef = useRef<LocalPhoto | null>(null);

  const previewName = useMemo(
    () => [form.firstName, form.middleName, form.surname].map((value) => value.trim()).filter(Boolean).join(" "),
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
          setForm({ firstName: sessionCard.firstName, middleName: sessionCard.middleName ?? "", surname: sessionCard.surname });
          if (demoVoterCardIsExpired(sessionCard)) {
            clearDemoVoterCard(sessionCard.voterId);
            await clearIssuedVoterCardLocalData(sessionCard.voterId);
            setState("expired");
          } else {
            const storedPhoto = await getIssuedVoterCardPhoto(sessionCard.voterId);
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
          setForm({ firstName: draft.firstName, middleName: draft.middleName, surname: draft.surname });
          if (draft.photo) replacePhoto(draft.photo);
        }
      } catch {
        if (!cancelled) setStorageWarning("Local draft and photograph restoration are unavailable in this browser. You can still generate a card without a photograph.");
      } finally {
        if (!cancelled) setRestorationComplete(true);
      }
    };
    void restore();
    return () => { cancelled = true; };
  }, [replacePhoto]);

  useEffect(() => () => {
    window.clearTimeout(settleTimer.current);
    window.clearTimeout(draftTimer.current);
    if (photoRef.current) URL.revokeObjectURL(photoRef.current.url);
  }, []);

  const expireCard = useCallback(() => {
    setState("expired");
    setStorageWarning("");
    if (card) {
      clearDemoVoterCard(card.voterId);
      void clearIssuedVoterCardLocalData(card.voterId).catch(() => undefined);
    }
    replacePhoto();
  }, [card, replacePhoto]);

  function scheduleDraftSave(values: VoterCardFormValues, currentPhoto = photoRef.current?.blob) {
    if (!restorationComplete || card || pendingRestore) return;
    window.clearTimeout(draftTimer.current);
    draftTimer.current = window.setTimeout(() => {
      const hasValues = Object.values(values).some((value) => value.trim());
      if (!hasValues && !currentPhoto) {
        void removeVoterCardDraft().catch(() => undefined);
        return;
      }
      void saveVoterCardDraft(values, currentPhoto).catch(() => {
        setStorageWarning("Your details could not be saved for restoration, but you can continue in this tab.");
      });
    }, 500);
  }

  function beginReveal(issuedCard: DemoVoterCard) {
    setCard(issuedCard);
    setReplayId((value) => value + 1);
    setState("revealing");
    window.clearTimeout(settleTimer.current);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    settleTimer.current = window.setTimeout(() => setState("issued"), reducedMotion ? 180 : 2800);
    window.setTimeout(
      () => presentationRef.current?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" }),
      80,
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
        body: JSON.stringify(form),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = result && typeof result === "object" && "message" in result && typeof result.message === "string"
          ? result.message
          : "The card could not be issued. Please try again.";
        throw new Error(message);
      }
      const issuedCard = result && typeof result === "object" && "card" in result ? result.card : null;
      if (!isDemoVoterCard(issuedCard)) throw new Error("The server returned an incomplete card. Please try again.");

      const sessionStored = storeDemoVoterCard(issuedCard);
      try {
        await saveIssuedVoterCardLocally(toDemoVoterCardDisplay(issuedCard), photoRef.current?.blob);
      } catch {
        setStorageWarning("Your card was issued, but this browser could not save it for restoration. Keep this tab open and download the private activation details.");
      }
      if (!sessionStored) {
        setStorageWarning("Your card was issued, but the registration handoff could not be saved. Keep this tab open and download the private activation details.");
      }
      if (photoRef.current) {
        try {
          await decodeObjectUrl(photoRef.current.url);
        } catch {
          setStorageWarning("Your card was issued, but its local portrait could not be decoded. The server record and private activation details are unaffected.");
        }
      }
      beginReveal(issuedCard);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "The card could not be issued.");
      setState("error");
    }
  }

  function replay() {
    if (!card || state === "revealing") return;
    setReplayId((value) => value + 1);
    setState("revealing");
    window.clearTimeout(settleTimer.current);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    settleTimer.current = window.setTimeout(() => setState("issued"), reducedMotion ? 180 : 2800);
  }

  async function restoreIssuedCard() {
    if (!pendingRestore) return;
    try {
      const storedPhoto = await getIssuedVoterCardPhoto(pendingRestore.voterId);
      if (storedPhoto) replacePhoto(storedPhoto);
      const restored = restoredDemoVoterCard(pendingRestore);
      setCard(restored);
      setForm({ firstName: restored.firstName, middleName: restored.middleName ?? "", surname: restored.surname });
      setPendingRestore(null);
      setState("issued");
    } catch {
      setStorageWarning("The saved card could not be restored from this device.");
    }
  }

  async function removePendingRestore() {
    if (!pendingRestore) return;
    await clearIssuedVoterCardLocalData(pendingRestore.voterId).catch(() => undefined);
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
  const hasDraftDetails = Boolean(photo || Object.values(form).some((value) => value.trim()));

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(300px,.78fr)_minmax(0,1.22fr)] lg:items-start xl:gap-16">
      <form className="portal-panel space-y-5 lg:sticky lg:top-6" onSubmit={issue} noValidate>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-emerald-800">
          <ShieldCheck className="size-4" aria-hidden="true" /> Academic demonstration
        </div>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Create your demo voter card</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">Personalise your voter card to explore the electoral simulation and participate in fictional elections.</p>
        </div>

        <PhotoSelector
          photoUrl={photo?.url ?? ""}
          disabled={!restorationComplete || isBusy || hasIssuedCard}
          onConfirm={(blob) => {
            replacePhoto(blob);
            void saveVoterCardDraft(form, blob).catch(() => setStorageWarning("The photograph is ready in this tab, but could not be saved for restoration."));
          }}
          onRemove={() => {
            replacePhoto();
            void saveVoterCardDraft(form, undefined).catch(() => undefined);
          }}
        />

        {fields.map(({ name, label, autoComplete }) => {
          const error = errors[name];
          return (
            <div className="grid gap-2" key={name}>
              <label className="text-sm font-semibold" htmlFor={`card-${name}`}>{label}</label>
              <input
                id={`card-${name}`}
                className="h-12 rounded border border-slate-300 bg-white px-3 text-base outline-none transition-[border-color,box-shadow] focus:border-emerald-700 focus:ring-3 focus:ring-emerald-700/15 aria-invalid:border-red-600"
                value={form[name]}
                onChange={(event) => {
                  const next = { ...form, [name]: event.target.value };
                  setForm(next);
                  scheduleDraftSave(next);
                  if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
                }}
                required={name !== "middleName"}
                autoComplete={autoComplete}
                maxLength={80}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `card-${name}-error` : undefined}
                disabled={!restorationComplete || isBusy || hasIssuedCard}
              />
              {error ? <p id={`card-${name}-error`} className="text-sm text-red-700">{error}</p> : null}
            </div>
          );
        })}

        {hasDraftDetails && !hasIssuedCard ? (
          <button type="button" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-600 underline" onClick={() => void clearDraft()}><Trash2 className="size-4" aria-hidden="true" /> Clear saved details</button>
        ) : null}
        {requestError ? <p role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{requestError}</p> : null}
        <button className="portal-button w-full" disabled={!restorationComplete || isBusy || hasIssuedCard}>
          {state === "submitting" ? <><LoaderCircle className="size-5 animate-spin" aria-hidden="true" /> Issuing your card…</> : !restorationComplete ? "Restoring saved details…" : "Generate Voter Card"}
        </button>
        <p className="text-xs leading-5 text-slate-500">Names and a confirmed portrait are saved locally for one hour while this draft is edited. The server creates the voter ID and private activation credential only after submission.</p>
      </form>

      <section ref={presentationRef} className={styles.presentation} aria-label="Voter card presentation">
        {pendingRestore ? (
          <div className="mx-auto mt-16 max-w-lg border border-emerald-900/20 bg-white p-6 shadow-xl">
            <p className="eyebrow">Saved on this browser profile</p>
            <h3 className="mt-3 text-2xl font-semibold">A demo voter card is available</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">Restore it to view the locally saved portrait and remaining registration time. This does not prove ownership or bypass the private activation credential.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" className="portal-button" onClick={() => void restoreIssuedCard()}>Restore saved card</button>
              <button type="button" className="portal-secondary" onClick={() => void removePendingRestore()}>Remove without viewing</button>
            </div>
          </div>
        ) : card ? (
          <>
            <VoterCardReveal key={replayId} card={card} photoUrl={photo?.url} revealing={state === "revealing"} replayId={replayId} expired={state === "expired"} />
            {state !== "revealing" ? (
              <VoterCardActions card={card} expired={state === "expired"} onExpire={expireCard} onReplay={replay} onGenerateAnother={() => void generateAnother()} onRemoveLocalDetails={() => void clearIssuedDetails()} />
            ) : null}
          </>
        ) : (
          <VoterCardPreview fullName={previewName} photoUrl={photo?.url} subdued={state === "submitting"} />
        )}
        {storageWarning ? <p role="status" className="mt-4 rounded border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">{storageWarning}</p> : null}
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {state === "submitting" ? "Issuing your voter card. The photograph remains on this device." : state === "revealing" ? "Your voter card was issued successfully." : state === "expired" ? "This voter card has expired." : ""}
        </div>
      </section>
    </div>
  );
}
