import { auth } from "@/lib/auth";
import { findRegistrationMatchByFullName } from "@/lib/voters/repository";
import { getVoterFullName, registrationSchema } from "@/lib/voters/schema";

export async function POST(request: Request) {
  const parsed = registrationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { message: "Review the information provided.", errors: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const voter = await findRegistrationMatchByFullName(parsed.data.voterId, parsed.data.fullName);
  if (!voter) {
    return Response.json(
      { message: "The Voter ID and full name do not match the electoral register." },
      { status: 400 },
    );
  }
  if (voter.status !== "active") {
    return Response.json({ message: "This voter record is not currently active." }, { status: 403 });
  }
  if (voter.authUserId) {
    return Response.json({ message: "An account has already been activated for this voter." }, { status: 409 });
  }

  return auth.api.signUpEmail({
    asResponse: true,
    headers: request.headers,
    body: {
      name: getVoterFullName(voter),
      email: voter.email,
      password: parsed.data.password,
      voterId: voter.voterId,
      surname: voter.surname,
      dateOfBirth: voter.dateOfBirth,
    },
  });
}
