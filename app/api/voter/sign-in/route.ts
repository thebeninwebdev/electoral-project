import { z } from "zod";
import { auth } from "@/lib/auth";
import { getVoterModel } from "@/models/voter";
import { rejectCrossOrigin, allowActivation } from "@/lib/request-security";

const schema = z.object({ voterId: z.string().trim().min(6).max(35), password: z.string().min(1).max(512) });
export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ message: "Invalid voter ID or password." }, { status: 401 });
  const voterId = parsed.data.voterId.toUpperCase();
  if (!(await allowActivation("login:" + voterId)))
    return Response.json({ message: "Too many attempts. Try again later." }, { status: 429 });
  const voter = await (await getVoterModel()).findOne({ voterId, authUserId: { $exists: true } });
  if (!voter) return Response.json({ message: "Invalid voter ID or password." }, { status: 401 });
  try {
    return await auth.api.signInEmail({
      asResponse: true, headers: request.headers,
      body: { email: voter.email, password: parsed.data.password },
    });
  } catch {
    return Response.json({ message: "Invalid voter ID or password." }, { status: 401 });
  }
}
