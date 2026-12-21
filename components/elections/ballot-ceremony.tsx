"use client";

import { useEffect, useRef } from "react";
import { CEREMONY_DURATION, createBallotScene } from "./ballot-ceremony-scene";

export function BallotCeremony({ practiceMode, onComplete }: {
  practiceMode: boolean;
  onComplete: () => void;
}) {
  const sceneRef = useRef<HTMLCanvasElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const canvas = sceneRef.current;
    const context = canvas?.getContext("2d");
    let done = false;
    let frame = 0;
    let watchdog = 0;
    const finish = () => {
      if (done) return;
      done = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(watchdog);
      onComplete();
    };
    if (media.matches || !canvas || !context) {
      finish();
      return;
    }

    try {
      const scene = createBallotScene(context, practiceMode);
      const start = performance.now();
      skipRef.current?.focus({ preventScroll: true });
      function tick(now: number) {
        if (done || !canvas || !context) return;
        try {
          const width = canvas.clientWidth, height = canvas.clientHeight;
          const ratio = Math.min(window.devicePixelRatio || 1, 2);
          const pixelWidth = Math.round(width * ratio);
          const pixelHeight = Math.round(height * ratio);
          if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
            canvas.width = pixelWidth;
            canvas.height = pixelHeight;
          }
          context.setTransform(ratio, 0, 0, ratio, 0, 0);
          const elapsed = now - start;
          scene.draw(width, height, elapsed);
          if (elapsed >= CEREMONY_DURATION) finish();
          else frame = requestAnimationFrame(tick);
        } catch {
          finish();
        }
      }
      frame = requestAnimationFrame(tick);
      watchdog = window.setTimeout(finish, CEREMONY_DURATION + 350);
    } catch {
      finish();
    }

    const onMotionChange = (event: MediaQueryListEvent) => { if (event.matches) finish(); };
    media.addEventListener?.("change", onMotionChange);
    return () => {
      done = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(watchdog);
      media.removeEventListener?.("change", onMotionChange);
    };
  }, [practiceMode, onComplete]);

  return (
    <section
      className="ceremony-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ceremony-title"
      onKeyDown={(event) => {
        if (event.key === "Escape") onComplete();
        if (event.key === "Tab") {
          event.preventDefault();
          skipRef.current?.focus();
        }
      }}
    >
      <div className="ceremony-caption">
        <p className="ceremony-eyebrow">{practiceMode ? "Election replay" : "Electoral simulation"}</p>
        <h2 id="ceremony-title">Ballot accepted</h2>
        <p role="status">Your {practiceMode ? "practice " : ""}vote has been recorded.</p>
      </div>
      <canvas ref={sceneRef} className="ballot-ceremony-canvas" aria-hidden="true" />
      <button ref={skipRef} type="button" className="ceremony-skip" onClick={onComplete}>Skip animation</button>
    </section>
  );
}
