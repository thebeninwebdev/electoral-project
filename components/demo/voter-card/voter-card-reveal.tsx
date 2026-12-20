"use client";

import { useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { RotateCcw } from "lucide-react";
import type { DemoVoterCard } from "@/lib/demo/voter-card-types";
import { VoterCardBack } from "./voter-card-back";
import { VoterCardFront } from "./voter-card-front";
import styles from "./voter-card.module.css";

type Props = {
  card: DemoVoterCard;
  revealing: boolean;
  replayId: number;
  expired?: boolean;
  photoUrl?: string;
  onReplay?: () => void;
};

export function VoterCardReveal({
  card,
  revealing,
  replayId,
  expired = false,
  photoUrl = "",
  onReplay,
}: Props) {
  const reduceMotion = useReducedMotion();
  const [flipped, setFlipped] = useState(false);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [5.5, -5.5]), {
    stiffness: 170,
    damping: 26,
    mass: 0.9,
  });
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-7, 7]), {
    stiffness: 170,
    damping: 26,
    mass: 0.9,
  });
  const glareX = useTransform(pointerX, [-0.5, 0.5], [12, 88]);
  const glareY = useTransform(pointerY, [-0.5, 0.5], [12, 88]);
  const glareBackground = useTransform(
    [glareX, glareY],
    ([x, y]) =>
      `radial-gradient(circle at ${x}% ${y}%, rgba(255,255,255,0.24), rgba(196,174,123,0.08) 32%, transparent 66%)`,
  );

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (reduceMotion || revealing || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
  }

  function resetPointer() {
    pointerX.set(0);
    pointerY.set(0);
  }

  const shouldAnimateReveal = revealing && !reduceMotion;

  // Stage 2 (Formation: 300-800ms) -> Stage 5 (Arrival: 2000-2400ms)
  const tiltAnimate = shouldAnimateReveal
    ? {
        opacity: [0, 0.92, 1, 1],
        y: [52, 8, -4, 0],
        scale: [0.9, 0.96, 1.012, 1],
      }
    : { opacity: 1, y: 0, scale: 1 };

  // Stage 3 (Personalisation: 800-1400ms) controlled 3D rotation from back to personalised front
  const cardRotateInitial = shouldAnimateReveal ? { rotateY: 180, rotateX: -7 } : false;
  const cardRotateAnimate = shouldAnimateReveal
    ? { rotateY: 360, rotateX: 0 }
    : { rotateY: flipped ? 180 : 0, rotateX: 0 };

  return (
    <div
      className={`${styles.issuedStage} ${shouldAnimateReveal ? styles.isRevealing : ""} ${expired ? styles.expired : ""}`}
    >
      {/* Environmental shadow beneath card, synchronized with formation & arrival */}
      <motion.div
        className={styles.stageShadow}
        initial={shouldAnimateReveal ? { opacity: 0.08, scaleX: 0.62, y: 12 } : false}
        animate={
          shouldAnimateReveal
            ? { opacity: [0.08, 0.34, 0.52, 0.46], scaleX: [0.62, 0.88, 1.03, 1], y: [12, 4, -2, 0] }
            : { opacity: expired ? 0.24 : 0.46, scaleX: 1, y: 0 }
        }
        transition={
          shouldAnimateReveal
            ? { delay: 0.28, duration: 2.0, times: [0, 0.3, 0.72, 1], ease: [0.22, 1, 0.36, 1] }
            : { duration: reduceMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }
        }
        aria-hidden="true"
      />

      <motion.div
        className={styles.tiltLayer}
        style={reduceMotion ? undefined : { rotateX, rotateY }}
        initial={shouldAnimateReveal ? { opacity: 0, y: 52, scale: 0.9 } : false}
        animate={tiltAnimate}
        transition={
          shouldAnimateReveal
            ? { delay: 0.28, duration: 2.05, times: [0, 0.28, 0.78, 1], ease: [0.22, 1, 0.36, 1] }
            : { duration: reduceMotion ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }
        }
        onPointerMove={handlePointerMove}
        onPointerLeave={resetPointer}
      >
        <motion.div
          className={`${styles.cardObject} ${shouldAnimateReveal ? styles.personalising : ""}`}
          initial={cardRotateInitial}
          animate={cardRotateAnimate}
          transition={
            shouldAnimateReveal
              ? { delay: 0.78, duration: 0.72, ease: [0.32, 0.04, 0.16, 1] }
              : { duration: reduceMotion ? 0 : 0.64, ease: [0.22, 1, 0.36, 1] }
          }
        >
          <VoterCardFront card={card} photoUrl={photoUrl} hidden={flipped && !shouldAnimateReveal} />
          <VoterCardBack hidden={!flipped || shouldAnimateReveal} />

          {/* Subtle laminated physical thickness rim */}
          <span className={styles.cardEdge} aria-hidden="true" />

          {/* Dynamic pointer-driven specular glare (mouse only, desktop) */}
          {!reduceMotion && !revealing ? (
            <motion.span
              className={styles.pointerGlare}
              style={{ background: glareBackground }}
              aria-hidden="true"
            />
          ) : null}

          {/* Stage 4 (Illumination: 1400-2000ms) GPU-composited light sweep */}
          {shouldAnimateReveal ? (
            <span
              key={`sweep-${replayId}`}
              className={styles.illuminationLayer}
              aria-hidden="true"
            >
              <span className={styles.laminateSweep} />
              <span className={styles.edgeSheen} />
            </span>
          ) : null}
        </motion.div>
      </motion.div>

      {/* Subtle floating stage controls (fade in cleanly after arrival) */}
      <motion.div
        className={styles.stageControls}
        initial={shouldAnimateReveal ? { opacity: 0, y: 8 } : false}
        animate={revealing ? { opacity: 0, y: 8 } : { opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className={styles.faceToggle} role="group" aria-label="Card side">
          <button
            type="button"
            className={`${styles.faceToggleBtn} ${!flipped ? styles.faceToggleActive : ""}`}
            onClick={() => setFlipped(false)}
            disabled={revealing}
            aria-pressed={!flipped}
          >
            {!flipped ? (
              <motion.span
                layoutId="cardFaceIndicator"
                className={styles.faceTogglePill}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                aria-hidden="true"
              />
            ) : null}
            <span className={styles.faceToggleLabel}>Front</span>
          </button>
          <button
            type="button"
            className={`${styles.faceToggleBtn} ${flipped ? styles.faceToggleActive : ""}`}
            onClick={() => setFlipped(true)}
            disabled={revealing}
            aria-pressed={flipped}
          >
            {flipped ? (
              <motion.span
                layoutId="cardFaceIndicator"
                className={styles.faceTogglePill}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                aria-hidden="true"
              />
            ) : null}
            <span className={styles.faceToggleLabel}>Back</span>
          </button>
        </div>

        {!expired && onReplay ? (
          <button
            type="button"
            className={styles.stageReplayBtn}
            onClick={() => {
              setFlipped(false);
              onReplay();
            }}
            disabled={revealing}
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Replay reveal</span>
          </button>
        ) : null}
      </motion.div>

      <p className={styles.stageCaption} aria-hidden="true">
        {shouldAnimateReveal ? (
          "Personalising your digital voter card"
        ) : expired ? (
          "Activation window has closed"
        ) : flipped ? (
          "Academic research simulation · reverse side"
        ) : (
          <>
            <span className={styles.desktopHint}>
              Move cursor over card to inspect surface
            </span>
            <span className={styles.touchHint}>
              Tap Back to inspect reverse side
            </span>
          </>
        )}
      </p>
    </div>
  );
}
