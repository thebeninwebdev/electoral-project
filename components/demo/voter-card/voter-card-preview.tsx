"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { SimulationEmblem, VoterCardArtwork } from "./voter-card-artwork";
import styles from "./voter-card.module.css";

function previewInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toLocaleUpperCase();
}

export function VoterCardPreview({
  fullName,
  photoUrl = "",
  subdued = false,
  savedNotice = false,
}: {
  fullName: string;
  photoUrl?: string;
  subdued?: boolean;
  savedNotice?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [4, -4]), {
    stiffness: 150,
    damping: 26,
  });
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-5, 5]), {
    stiffness: 150,
    damping: 26,
  });
  const glareX = useTransform(pointerX, [-0.5, 0.5], [15, 85]);
  const glareY = useTransform(pointerY, [-0.5, 0.5], [15, 85]);
  const glareBackground = useTransform(
    [glareX, glareY],
    ([x, y]) =>
      `radial-gradient(circle at ${x}% ${y}%, rgba(255,255,255,0.22), rgba(255,255,255,0.04) 38%, transparent 70%)`,
  );

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (reduceMotion || subdued || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
  }

  function resetPointer() {
    pointerX.set(0);
    pointerY.set(0);
  }

  const initials = previewInitials(fullName);

  return (
    <div
      className={`${styles.previewScene} ${subdued ? styles.subdued : ""}`}
      aria-label="Unissued sample voter card preview"
    >
      <div className={styles.stageShadow} aria-hidden="true" />
      <motion.div
        className={styles.tiltLayer}
        style={reduceMotion ? undefined : { rotateX, rotateY }}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetPointer}
      >
        <div className={`${styles.face} ${styles.front} ${styles.previewCard}`}>
          <div className={styles.artwork}>
            <VoterCardArtwork />
          </div>
          <div className={styles.surfaceLaminate} aria-hidden="true" />
          <div className={styles.accentRule} aria-hidden="true" />

          <header className={styles.header}>
            <SimulationEmblem compact />
            <div className={styles.heading}>
              <p>Electoral Research Simulation</p>
              <strong>Digital Voter Card</strong>
            </div>
            <span className={`${styles.demoMark} ${styles.previewMark}`}>
              {savedNotice ? "SAVED" : "PREVIEW"}
            </span>
          </header>

          <div className={styles.identity}>
            <div
              className={`${styles.portrait} ${photoUrl || initials ? "" : styles.emptyPortrait}`}
              aria-hidden="true"
            >
              {photoUrl ? (
                // Local object URLs must not pass through the Next.js image optimizer.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl} alt="" className={styles.portraitPhoto} />
              ) : initials ? (
                <span className={styles.portraitMonogram}>{initials}</span>
              ) : (
                <svg
                  viewBox="0 0 48 64"
                  className={styles.portraitSilhouette}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                >
                  <circle cx="24" cy="22" r="8.5" />
                  <path d="M9 50c1.8-9.5 7.6-14.5 15-14.5S37.2 40.5 39 50" strokeLinecap="round" />
                </svg>
              )}
              <span className={styles.portraitFrameHighlight} aria-hidden="true" />
            </div>

            <div className={styles.details}>
              <div className={styles.nameBlock}>
                <span>{savedNotice ? "Stored Record" : "Full Name"}</span>
                <strong className={fullName ? undefined : styles.placeholderText}>
                  {savedNotice
                    ? "Restore to view details"
                    : fullName || "Your name appears here"}
                </strong>
              </div>

              <div className={styles.voterId}>
                <span>Simulation Voter ID</span>
                <strong className={styles.awaiting}>
                  {savedNotice ? "SIM-••••-••••••" : "Issued on generation"}
                </strong>
              </div>

              <dl className={styles.dates}>
                <div>
                  <dt>Issued</dt>
                  <dd className={styles.placeholderText}>—</dd>
                </div>
                <div>
                  <dt>Valid For</dt>
                  <dd className={styles.placeholderText}>24 hours</dd>
                </div>
              </dl>
            </div>
          </div>

          <span className={styles.foilSeal} aria-hidden="true">
            <SimulationEmblem compact tone="foil" />
          </span>

          {!reduceMotion ? (
            <motion.span
              className={styles.pointerGlare}
              style={{ background: glareBackground }}
              aria-hidden="true"
            />
          ) : null}

          <footer className={styles.footer}>
            <strong>ACADEMIC SIMULATION — NOT A VALID ID</strong>
            <span>Unissued preview</span>
          </footer>
        </div>
      </motion.div>
      <p className={styles.stageCaption} aria-hidden="true">
        {savedNotice
          ? "Saved locally on this browser profile"
          : subdued
            ? "Issuing your simulation credential…"
            : "Live preview · updates as you type"}
      </p>
    </div>
  );
}
