"use client";

import { useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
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
};

export function VoterCardReveal({ card, revealing, replayId, expired = false, photoUrl = "" }: Props) {
  const reduceMotion = useReducedMotion();
  const [flipped, setFlipped] = useState(false);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [5, -5]), { stiffness: 180, damping: 24 });
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-6, 6]), { stiffness: 180, damping: 24 });
  const shineX = useTransform(pointerX, [-0.5, 0.5], [20, 80]);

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

  const arrival = reduceMotion || !revealing
    ? { opacity: 1, y: 0, scale: 1 }
    : { opacity: [0.6, 1, 1], y: [44, -8, 0], scale: [0.9, 1.015, 1] };

  return (
    <div className={`${styles.issuedStage} ${expired ? styles.expired : ""}`}>
      <motion.div
        className={styles.issuedShadow}
        initial={revealing && !reduceMotion ? { opacity: 0.2, scaleX: 0.72, y: -20 } : false}
        animate={{ opacity: expired ? 0.18 : 0.38, scaleX: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.75, ease: [0.22, 1, 0.36, 1] }}
        aria-hidden="true"
      />
      <motion.div
        className={styles.tiltLayer}
        style={reduceMotion ? undefined : { rotateX, rotateY }}
        initial={false}
        animate={arrival}
        transition={{ duration: reduceMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetPointer}
      >
        <motion.div
          className={`${styles.cardObject} ${revealing && !reduceMotion ? styles.personalising : ""}`}
          initial={revealing && !reduceMotion ? { rotateY: 180, rotateX: -4 } : false}
          animate={{ rotateY: flipped ? 180 : revealing && !reduceMotion ? 360 : 0, rotateX: 0 }}
          transition={revealing && !reduceMotion
            ? { delay: 0.38, duration: 0.78, ease: [0.45, 0, 0.16, 1] }
            : { duration: reduceMotion ? 0 : 0.62, ease: [0.22, 1, 0.36, 1] }}
        >
          <VoterCardFront card={card} photoUrl={photoUrl} hidden={flipped} />
          <VoterCardBack hidden={!flipped} />
          <span className={styles.cardEdge} aria-hidden="true" />
          <motion.span
            className={styles.pointerReflection}
            aria-hidden="true"
            style={reduceMotion ? undefined : { left: shineX }}
          />
          {revealing && !reduceMotion ? (
            <>
              <span key={`scan-${replayId}`} className={styles.scanLight} aria-hidden="true" />
              <span key={`laminate-${replayId}`} className={styles.laminateSweep} aria-hidden="true" />
            </>
          ) : null}
        </motion.div>
      </motion.div>
      <button
        type="button"
        className={styles.flipButton}
        onClick={() => setFlipped((value) => !value)}
        disabled={revealing}
        aria-pressed={flipped}
      >
        {flipped ? "Show card front" : "Flip card"}
      </button>
    </div>
  );
}
