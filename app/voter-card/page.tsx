import Link from "next/link";
import { PortalHeader, Footer } from "@/components/portal";
import { VoterCardForm } from "@/components/demo/voter-card-form";

export const metadata = {
  title: "Create a Demo Voter Card",
  description: "Create an academic demo voter record to explore the Nigerian electoral system prototype.",
};
export default function DemoCardPage() {
  return (<>
    <PortalHeader />
    <main id="main-content" className="portal-container overflow-hidden py-10 sm:py-14">
      <div className="mb-9 max-w-3xl">
        <p className="eyebrow">Academic demonstration · Credential issuance</p>
        <h1 className="page-title">Your entry to the electoral simulation</h1>
        <p className="mt-5 leading-7 text-slate-600">
          Create a personalised fictional credential, then use it to activate your research account. It is an academic replica—not a Nigerian voter identification document.
        </p>
      </div>
      <VoterCardForm />
      <p className="mt-10 text-sm">Already have a valid demo card? <Link href="/register" className="font-semibold text-emerald-800 underline">Activate your account</Link>.</p>
    </main>
    <Footer />
  </>);
}
