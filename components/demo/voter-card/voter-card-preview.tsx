import { SimulationEmblem, VoterCardArtwork } from "./voter-card-artwork";
import styles from "./voter-card.module.css";

export function VoterCardPreview({ fullName, photoUrl = "", subdued = false }: { fullName: string; photoUrl?: string; subdued?: boolean }) {
  return (
    <div className={`${styles.previewScene} ${subdued ? styles.subdued : ""}`} aria-label="Unissued sample voter card preview">
      <div className={styles.previewShadow} aria-hidden="true" />
      <div className={`${styles.face} ${styles.front} ${styles.previewCard}`}>
        <div className={styles.artwork}><VoterCardArtwork /></div>
        <div className={styles.previewSample} aria-hidden="true">SAMPLE</div>
        <header className={styles.header}>
          <SimulationEmblem compact />
          <div className={styles.heading}>
            <p>Nigerian Electoral Simulation</p>
            <strong>Unissued Demo Card</strong>
          </div>
          <span className={styles.demoMark}>SAMPLE</span>
        </header>
        <div className={styles.identity}>
          <div className={`${styles.portrait} ${photoUrl ? "" : styles.emptyPortrait}`} aria-hidden="true">
            {photoUrl ? (
              // Local object URLs must not pass through the Next.js image optimizer.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt="" className={styles.portraitPhoto} />
            ) : <span>—</span>}
          </div>
          <div className={styles.details}>
            <div className={styles.nameBlock}>
              <span>Preview name</span>
              <strong>{fullName || "Your name will appear here"}</strong>
            </div>
            <div className={styles.voterId}>
              <span>Simulation voter ID</span>
              <strong className={styles.awaiting}>Awaiting secure issuance</strong>
            </div>
            <dl className={styles.dates}>
              <div><dt>Date issued</dt><dd>—</dd></div>
              <div><dt>Registration deadline</dt><dd>—</dd></div>
            </dl>
          </div>
        </div>
        <footer className={styles.footer}>
          <strong>ACADEMIC SAMPLE — NOT VALID FOR VOTING</strong>
          <span>No credential has been issued.</span>
        </footer>
      </div>
    </div>
  );
}
