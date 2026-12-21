import Link from "next/link";
import { EndSimulationButton } from "@/components/simulation/end-simulation-button";

export function VoterShell({
  voterLabel,
  children,
}: {
  voterLabel: string;
  children: React.ReactNode;
}) {
  return (
    <div className="polling-station min-h-screen">
      <header className="voter-header">
        <div className="voter-header__inner">
          <Link href="/dashboard" className="voter-brand" aria-label="National Electoral Portal, elections home">
            <span className="voter-brand__seal" aria-hidden="true">NEP</span>
            <span>
              <strong>National Electoral Portal</strong>
              <small>Academic voting simulation</small>
            </span>
          </Link>
          <details className="identity-menu">
            <summary>
              <span className="identity-menu__avatar" aria-hidden="true">V</span>
              <span className="identity-menu__label">{voterLabel}</span>
              <span aria-hidden="true">⌄</span>
            </summary>
            <div className="identity-menu__panel">
              <p className="identity-menu__meta">Simulation voter</p>
              <Link href="/voter-card">View voter card</Link>
              <Link href="/voter/participation">Participation record</Link>
              <div className="identity-menu__exit"><EndSimulationButton /></div>
            </div>
          </details>
        </div>
      </header>
      <main id="main-content" className="election-main">{children}</main>
      <footer className="voter-footer">
        Academic prototype · Not affiliated with INEC · <Link href="/security">Security and privacy</Link>
      </footer>
    </div>
  );
}

export function VotingShell({
  title,
  jurisdiction,
  practiceMode = false,
  children,
}: {
  title: string;
  jurisdiction: string;
  practiceMode?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="voting-workspace">
      <header className="voting-workspace__header">
        <Link href="/dashboard" className="back-link">← Back to elections</Link>
        <div className="voting-workspace__identity">
          <div>
            <p>{title}</p>
            <span>{jurisdiction}</span>
          </div>
          {practiceMode && <span className="replay-badge">Election replay</span>}
        </div>
      </header>
      <main id="main-content" className="voting-workspace__main">{children}</main>
    </div>
  );
}
