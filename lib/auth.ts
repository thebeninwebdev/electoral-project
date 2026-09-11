import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { betterAuth } from "better-auth/minimal";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { z } from "zod";

import { getDatabase, mongoClient } from "@/lib/db/mongodb";
import { findRegistrationMatch, linkVoterToUser } from "@/lib/voters/repository";

const signUpIdentitySchema = z.object({
  voterId: z.string().trim().min(1),
  surname: z.string().trim().min(1),
  dateOfBirth: z.iso.date(),
  email: z.email().trim(),
});

export const auth = betterAuth({
  appName: "National Electoral Portal",
  database: mongodbAdapter(getDatabase(), {
    client: mongoClient,
    transaction: false,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
  },
  user: {
    modelName: "users",
    additionalFields: {
      voterId: { type: "string", required: false, input: true, returned: false },
      surname: { type: "string", required: false, input: true, returned: false },
      dateOfBirth: { type: "string", required: false, input: true, returned: false },
    },
  },
  session: { modelName: "sessions" },
  account: { modelName: "accounts" },
  verification: { modelName: "verifications" },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") return;

      const identity = signUpIdentitySchema.safeParse(ctx.body);
      if (!identity.success) {
        throw new APIError("BAD_REQUEST", {
          message: "Complete all voter verification fields.",
        });
      }

      const voter = await findRegistrationMatch(identity.data);
      if (!voter) {
        throw new APIError("BAD_REQUEST", {
          message: "The information provided does not match the electoral register.",
        });
      }
      if (voter.status !== "active") {
        throw new APIError("FORBIDDEN", {
          message: "This voter record is not currently active.",
        });
      }
      if (voter.authUserId) {
        throw new APIError("CONFLICT", {
          message: "An account has already been activated for this voter.",
        });
      }

      return {
        context: {
          ...ctx,
          body: {
            ...ctx.body,
            name: `${voter.firstName} ${voter.surname}`,
            email: voter.email,
            voterId: voter.voterId,
            surname: voter.surname,
            dateOfBirth: voter.dateOfBirth,
          },
        },
      };
    }),
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") return;
      const voterId = ctx.body?.voterId;
      const userId = ctx.context.newSession?.user.id;
      if (typeof voterId === "string" && userId) {
        await linkVoterToUser(voterId, userId);
      }
    }),
  },
  plugins: [admin(), nextCookies()],
});
