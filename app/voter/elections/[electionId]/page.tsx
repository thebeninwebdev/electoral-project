import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Landmark, ShieldAlert } from "@/components/ui/icons";
import { BallotForm, type BallotCandidate } from "@/components/elections/ballot-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getRaceForVoter } from "@/lib/elections/service";

export const dynamic = "force-dynamic";
function Message({ title, message }: { title: string; message: string }) { return <main className="grid min-h-screen place-items-center bg-slate-50 p-6"><Card className="w-full max-w-lg"><CardContent className="py-10 text-center"><ShieldAlert className="mx-auto size-10 text-amber-600" /><h1 className="mt-4 text-2xl font-bold">{title}</h1><p className="mt-2 text-sm text-slate-600">{message}</p><Button asChild variant="outline" className="mt-6"><Link href="/voter/elections">Back to elections</Link></Button></CardContent></Card></main>; }
export default async function RacePage({ params }: { params: Promise<{ electionId: string }> }) {
  const { electionId: raceId } = await params;
  const result = await getRaceForVoter(raceId);
  if (!result.context) redirect("/login");
  if (!result.race) return <Message title="Race not found" message="The requested electoral race is unavailable." />;
  if (!result.eligible) return <Message title="You are not eligible" message="This race does not match your registered electoral location." />;
  if (result.hasVoted) return <Message title="Vote already submitted" message="You have already voted in this race." />;
  if (result.race.effectiveStatus !== "ongoing") return <Message title="Voting is not open" message="This race is outside its configured voting window." />;
  return <main className="min-h-screen bg-slate-50"><header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4"><Landmark className="size-6 text-[#008753]" /><span className="font-bold">National Electoral Portal</span></div></header><div className="mx-auto max-w-3xl px-4 py-8"><nav className="mb-6 text-sm text-slate-500"><Link href="/voter/elections" className="hover:text-[#008753]">My elections</Link> / Ballot</nav><Card><CardHeader className="border-b border-slate-100 pb-5"><div className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 className="size-4" />Eligibility confirmed</div><CardTitle className="mt-2 text-2xl">{result.race.title}</CardTitle><p className="text-sm text-slate-600">Voting closes {new Intl.DateTimeFormat("en-NG", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(result.race.endsAt))} WAT.</p></CardHeader><CardContent className="pt-6"><BallotForm raceId={raceId} candidates={result.candidates as unknown as BallotCandidate[]} /></CardContent></Card></div></main>;
}
