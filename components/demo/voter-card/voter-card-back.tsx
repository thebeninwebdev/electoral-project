import { SimulationEmblem, VoterCardArtwork } from "./voter-card-artwork";
import styles from "./voter-card.module.css";

export function VoterCardBack({ hidden = false }: { hidden?: boolean }) {
  return (
    <div className={`${styles.face} ${styles.back}`} aria-label="Back of issued demo voter card" aria-hidden={hidden || undefined}>
      <div className={styles.artwork}><VoterCardArtwork dark /></div>
      <div className={styles.backBand} aria-hidden="true" />
      <div className={styles.backContent}>
        <SimulationEmblem />
        <p className={styles.backKicker}>Academic Research Project</p>
        <h3>Nigerian Electoral Simulation</h3>
        <p className={styles.backCopy}>
          This card is issued exclusively for educational simulation and cannot be used in an official election.
        </p>
        <p className={styles.backNotice}>FICTIONAL CREDENTIAL · NO GOVERNMENT AFFILIATION</p>
      </div>
    </div>
  );
}
