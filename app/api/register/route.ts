import { rejectCrossOrigin } from "@/lib/request-security";
import { allowActivation } from "@/lib/request-security";
import { auth } from "@/lib/auth";
import { findRegistrationMatchByFullName } from "@/lib/voters/repository";
import { getVoterFullName, registrationSchema } from "@/lib/voters/schema";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const parsed = registrationSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return Response.json(
      {
        message: "Review the information provided.",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  if (!(await allowActivation("register:" + parsed.data.voterId)))
    return Response.json(
      {
        message:
          "Too many activation attempts. Please wait before trying again.",
      },
      { status: 429 },
    );
  const voter = await findRegistrationMatchByFullName(
    parsed.data.voterId,
    parsed.data.fullName,
  );
  if (!voter || voter.status !== "active" || voter.authUserId)
    return Response.json(
      {
        message:
          "Activation could not be completed with these details. Check your information or contact the project administrator.",
      },
      { status: 400 },
    );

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
