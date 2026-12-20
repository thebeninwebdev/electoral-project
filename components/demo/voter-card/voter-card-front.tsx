import type { DemoVoterCard } from "@/lib/demo/voter-card-types";
import { SimulationEmblem, VoterCardArtwork } from "./voter-card-artwork";
import styles from "./voter-card.module.css";

function initials(card: DemoVoterCard) {
  return `${card.firstName[0] ?? ""}${card.surname[0] ?? ""}`.toLocaleUpperCase();
}

function cardDate(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function VoterCardFront({ card, photoUrl = "", hidden = false }: { card: DemoVoterCard; photoUrl?: string; hidden?: boolean }) {
  return (
    <div className={`${styles.face} ${styles.front}`} aria-label="Front of issued demo voter card" aria-hidden={hidden || undefined}>
      <div className={styles.artwork}><VoterCardArtwork /></div>
      <div className={styles.watermark} aria-hidden="true">ACADEMIC SIMULATION</div>
      <header className={styles.header}>
        <SimulationEmblem compact />
        <div className={styles.heading}>
          <p>Nigerian Electoral Simulation</p>
          <strong>Demo Voter Card</strong>
        </div>
        <span className={styles.demoMark}>DEMO</span>
      </header>

      <div className={styles.identity}>
        <div className={styles.portrait}>
          {photoUrl ? (
            // Local object URLs must not pass through the Next.js image optimizer.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt="" className={styles.portraitPhoto} />
          ) : (
            <>
              <span className={styles.portraitRings} aria-hidden="true" />
              <span>{initials(card)}</span>
            </>
          )}
        </div>
        <div className={styles.details}>
          <div className={styles.nameBlock}>
            <span>Registered name</span>
            <strong>{card.fullName}</strong>
          </div>
          <div className={styles.voterId}>
            <span>Simulation voter ID</span>
            <strong>{card.voterId}</strong>
          </div>
          <dl className={styles.dates}>
            <div><dt>Date issued</dt><dd>{cardDate(card.issuedAt)}</dd></div>
            <div><dt>Registration deadline</dt><dd>{cardDate(card.expiresAt)}</dd></div>
          </dl>
        </div>
      </div>

      <footer className={styles.footer}>
        <strong>ACADEMIC REPLICA — NOT VALID FOR VOTING</strong>
        <span>Replica for academic purposes only.</span>
      </footer>
      <span className={styles.hologram} aria-hidden="true"><SimulationEmblem compact /></span>
    </div>
  );
}
