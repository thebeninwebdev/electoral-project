import type { DemoVoterCard } from "@/lib/demo/voter-card-types";
import { SimulationEmblem, VoterCardArtwork } from "./voter-card-artwork";
import styles from "./voter-card.module.css";

function initials(card: DemoVoterCard) {
  return `${card.firstName[0] ?? ""}${card.surname[0] ?? ""}`.toLocaleUpperCase();
}

function cardDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function VoterCardFront({
  card,
  photoUrl = "",
  hidden = false,
}: {
  card: DemoVoterCard;
  photoUrl?: string;
  hidden?: boolean;
}) {
  return (
    <div
      className={`${styles.face} ${styles.front}`}
      aria-label="Front of issued demo voter card"
      aria-hidden={hidden || undefined}
    >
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
        <span className={styles.demoMark}>DEMO</span>
      </header>

      <div className={styles.identity}>
        <div className={styles.portrait}>
          {photoUrl ? (
            // Local object URLs must not pass through the Next.js image optimizer.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt="" className={styles.portraitPhoto} />
          ) : (
            <span className={styles.portraitMonogram}>{initials(card)}</span>
          )}
          <span className={styles.portraitFrameHighlight} aria-hidden="true" />
        </div>

        <div className={styles.details}>
          <div className={styles.nameBlock}>
            <span>Registered Name</span>
            <strong>{card.fullName}</strong>
          </div>

          <div className={styles.voterId}>
            <span>Simulation Voter ID</span>
            <strong>{card.voterId}</strong>
          </div>

          <dl className={styles.dates}>
            <div>
              <dt>Issued</dt>
              <dd>{cardDate(card.issuedAt)}</dd>
            </div>
            <div>
              <dt>Valid Until</dt>
              <dd>{cardDate(card.expiresAt)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <span className={styles.foilSeal} aria-hidden="true">
        <SimulationEmblem compact tone="foil" />
      </span>

      <footer className={styles.footer}>
        <strong>ACADEMIC SIMULATION — NOT A VALID ID</strong>
        <span>Fictional credential</span>
      </footer>
    </div>
  );
}
