export default function Loading() {
  return (
    <main
      className="portal-container py-16"
      aria-busy="true"
      aria-live="polite"
    >
      <p className="eyebrow">National Electoral Portal</p>
      <p className="mt-4 text-xl">Loading election services...</p>
    </main>
  );
}
