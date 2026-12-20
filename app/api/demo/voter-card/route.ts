import { z } from "zod";
import { NextResponse } from "next/server";
import { createDemoCard, demoCardIssueAllowed } from "@/lib/voters/demo-card";
import { allowActivation, rejectCrossOrigin } from "@/lib/request-security";

const schema = z.object({
  firstName: z.string().trim().min(1).max(80).regex(/^[\p{L}]+(?:[ '-][\p{L}]+)*$/u),
  middleName: z.string().trim().max(80).regex(/^[\p{L}]+(?:[ '-][\p{L}]+)*$/u).optional().or(z.literal("")),
  surname: z.string().trim().min(1).max(80).regex(/^[\p{L}]+(?:[ '-][\p{L}]+)*$/u),
});
export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ message: "Enter valid names using letters, spaces, hyphens or apostrophes." }, { status: 400 });
  if (!(await allowActivation("demo-card:" + demoCardIssueAllowed(request))))
    return NextResponse.json({ message: "Too many cards requested. Try again later." }, { status: 429 });
  try {
    const card = await createDemoCard(input.data);
    return NextResponse.json({ card }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ message: "The card could not be issued. Verify the location and try again." }, { status: 400 });
  }
}
