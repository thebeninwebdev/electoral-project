"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="portal-container py-16">
      <h1 className="page-title">This service is temporarily unavailable</h1>
      <p className="my-5 text-slate-600">
        Please try again shortly. If you were submitting a ballot, check
        participation before retrying.
      </p>
      <button className="portal-button" onClick={reset}>
        Try again
      </button>
      <a
        className="ml-4 text-emerald-800 underline"
        href="/voter/participation"
      >
        Check participation
      </a>
    </main>
  );
}
