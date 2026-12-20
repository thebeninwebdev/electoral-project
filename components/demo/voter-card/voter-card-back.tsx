import { SimulationEmblem, VoterCardArtwork } from "./voter-card-artwork";
import styles from "./voter-card.module.css";

export function VoterCardBack({ hidden = false }: { hidden?: boolean }) {
  return (
    <div
      className={`${styles.face} ${styles.back}`}
      aria-label="Back of issued demo voter card"
      aria-hidden={hidden || undefined}
    >
      <div className={styles.artwork}>
        <VoterCardArtwork dark />
      </div>
      <div className={styles.surfaceLaminateDark} aria-hidden="true" />

      <div className={styles.backBand} aria-hidden="true">
        <span className={styles.backBandText}>ELECTORAL RESEARCH PROTOTYPE · SIMULATION ONLY</span>
      </div>

      <div className={styles.backContent}>
        <SimulationEmblem tone="gold" />
        <p className={styles.backKicker}>Academic Research Simulation</p>
        <h3>Digital Civic Identity</h3>
        <p className={styles.backCopy}>
          Issued solely for interactive study of Nigerian electoral workflows.
          Carries no legal authority and cannot be used in an official election.
        </p>
        <div className={styles.backMeta} aria-hidden="true">
          <span>NO GOVERNMENT AFFILIATION</span>
          <span className={styles.backDot}>·</span>
          <span>24-HOUR ACTIVATION</span>
        </div>
      </div>

      <footer className={styles.backFooter}>
        <strong>ACADEMIC SIMULATION — NOT A VALID ID</strong>
        <span>Western Delta University prototype</span>
      </footer>
    </div>
  );
}
