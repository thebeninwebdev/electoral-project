import { AppNavigation } from "@/components/app-navigation";
import Link from "next/link";
import { getSimulationSession } from "@/lib/simulation/session";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { EndSimulationButton } from "@/components/simulation/end-simulation-button";

export async function PublicHeader() {
  const session = await getSimulationSession().catch(() => null);
  return <PortalHeader signedIn={Boolean(session)} />;
}

export function PortalHeader({ signedIn = false, practice = false }) {
  return (
    <header className="portal-header">
      <div className="portal-container">
        <div className="flex flex-wrap items-center justify-between gap-4 py-5">
          <Link href="/" prefetch={false} className="flex items-center gap-3">
            <span className="brand-mark" aria-hidden="true">
              N<span>E</span>P
            </span>
            <span className="font-semibold">
              National Electoral Portal
              <span className="block text-xs font-normal tracking-wide text-slate-300">
                Electronic voting - Academic project
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            {signedIn ? (
              <Link className="portal-button" href="/dashboard">
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/elections">Explore elections</Link>
                <Link className="portal-button" href="/voter-card">
                  Generate voter card
                </Link>
              </>
            )}
          </div>
        </div>
        <nav
          aria-label="Public navigation"
          className="flex flex-wrap gap-x-6 gap-y-3 border-t border-white/15 py-4 text-sm text-slate-200"
        >
          {[
            ["/elections", "Elections"],
            ["/voter-card", "Voter card"],
            ["/how-voting-works", "How voting works"],
            ["/results", "Results"],
            ["/security", "Security & verification"],
            ["/about", "About the project"],
          ].map(([href, label]) => (
            <Link
              key={href}
              prefetch={practice ? false : undefined}
              aria-current={practice && href === "/simulation" ? "page" : undefined}
              href={href}
              className="hover:text-white hover:underline"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="portal-container grid gap-6 py-9 sm:grid-cols-[1fr_2fr]">
        <Link href="/" prefetch={false} className="font-semibold">
          National Electoral Portal
        </Link>
        <p className="text-sm leading-6 text-slate-600">
          This academic prototype demonstrates electronic voting for Nigerian
          electoral processes. It is not affiliated with or operated by the
          Independent National Electoral Commission (INEC).{" "}
          <Link href="/security" prefetch={false} className="text-emerald-800 underline">
            Read the security and privacy limitations.
          </Link>
        </p>
      </div>
    </footer>
  );
}
export function Status({ value }: { value: string }) {
  return (
    <span
      className={
        "status-badge " +
        (value === "ongoing"
          ? "bg-emerald-50 text-emerald-800"
          : value === "scheduled"
            ? "bg-blue-50 text-blue-800"
            : "bg-slate-100 text-slate-700")
      }
    >
      {(
        {
          ongoing: "Voting open",
          scheduled: "Upcoming",
          completed: "Voting closed",
          draft: "Draft",
          cancelled: "Cancelled",
        } as Record<string, string>
      )[value] ?? value}
    </span>
  );
}
export function EmptyState({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="portal-panel py-10">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-2 text-sm leading-6 text-slate-600">{children}</div>
    </div>
  );
}
export function AppShell({
  admin = false,
  children,
}: {
  admin?: boolean;
  children: React.ReactNode;
}) {
  const links = admin
    ? [
        ["/admin", "Overview"],
        ["/admin/elections", "Elections & races"],
        ["/admin/elections#candidates", "Candidates"],
        ["/admin/elections#parties", "Political parties"],
        ["/admin/electoral-register", "Electoral register"],
        ["/admin/geographies", "Geographies"],
        ["/admin/results", "Results publication"],
        ["/admin/audit", "Audit log"],
        ["/admin/system", "System"],
      ]
    : [
        ["/dashboard", "Overview"],
        ["/voter/elections", "My elections"],
        ["/voter/participation", "Participation"],
        ["/voter/profile", "Electoral details"],
        ["/voter-card", "My voter card"],
      ];
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[230px_1fr]">
      <aside className="portal-header p-5 lg:sticky lg:top-0 lg:h-screen">
        <Link href="/" className="font-semibold">
          National Electoral Portal
        </Link>
        <p className="mt-2 text-xs text-slate-300">
          {admin ? "Election administration" : "Voter services"}
        </p>
        <AppNavigation
          links={links}
          label={admin ? "Administration" : "Voter navigation"}
        />

        <div className="mt-6">
          {admin ? <SignOutButton /> : <EndSimulationButton />}
        </div>
      </aside>
      <div className="min-w-0">
        <div className="border-b bg-white px-5 py-3 text-xs text-slate-600">
          Academic prototype - not affiliated with INEC.
        </div>
        <main id="main-content" className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
