import Link from "next/link";
import { PortalHeader, Footer } from "@/components/portal";
import { VoterCardForm } from "@/components/demo/voter-card-form";

export const metadata = {
  title: "Generate a Fictional Voter Card",
  description: "Create an academic demo voter record to explore the Nigerian electoral system prototype.",
};
export default function DemoCardPage() {
  return (<>
    <PortalHeader />
    <main id="main-content" className="portal-container py-12">
      <p className="eyebrow">Academic demonstration · Step 1</p>
      <h1 className="page-title">Generate your demo voter card</h1>
      <p className="my-6 max-w-3xl leading-7 text-slate-600">
        Start with a fictional voter record, then activate your account and replay an eligible completed election. These cards are not real Nigerian voter identification documents.
      </p>
      <VoterCardForm />
      <p className="mt-6 text-sm">Already have a demo card? <Link href="/register" className="font-semibold text-emerald-800 underline">Activate your account</Link>.</p>
    </main>
    <Footer />
  </>);
}
