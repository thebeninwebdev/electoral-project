import { sendPasswordResetEmail } from "@/lib/password-reset-email";
import { allowActivation } from "@/lib/request-security";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { betterAuth } from "better-auth/minimal";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { z } from "zod";
import { verifyDemoVoterClaim } from "@/lib/voters/demo-card";

import { getDatabase, mongoClient } from "@/lib/db/mongodb";
import {
  findRegistrationMatch,
  linkVoterToUser,
} from "@/lib/voters/repository";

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
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/request-password-reset": { window: 60, max: 3 },
      "/reset-password": { window: 60, max: 5 },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
    resetPasswordTokenExpiresIn: 30 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendPasswordResetEmail(user.email, url);
    },
  },
  user: {
    modelName: "users",
    additionalFields: {
      voterId: {
        type: "string",
        required: false,
        input: true,
        returned: false,
      },
      surname: {
        type: "string",
        required: false,
        input: true,
        returned: false,
      },
      dateOfBirth: {
        type: "string",
        required: false,
        input: true,
        returned: false,
      },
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

      if (!(await allowActivation(identity.data.voterId)))
        throw new APIError("TOO_MANY_REQUESTS", {
          message:
            "Too many activation attempts. Please wait before trying again.",
        });
      await getDatabase()
        .collection("users")
        .createIndex({ email: 1 }, { unique: true, name: "unique_auth_email" });
      const voter = await findRegistrationMatch(identity.data);
      if (!voter) {
        throw new APIError("BAD_REQUEST", {
          message:
            "The information provided does not match the electoral register.",
        });
      }
      if (voter.isDemo && !verifyDemoVoterClaim(voter, ctx.headers?.get("x-demo-card-claim"))) {
        throw new APIError("BAD_REQUEST", { message: "The demonstration card could not be verified." });
      }
      if (voter.status !== "active") {
        throw new APIError("FORBIDDEN", {
          message: "Activation could not be completed with these details.",
        });
      }
      if (voter.cardStatus === "expired" || (voter.cardStatus === "available" && voter.cardExpiresAt && voter.cardExpiresAt <= new Date())) {
        throw new APIError("BAD_REQUEST", { message: "This simulation voter card has expired. Generate a new card to continue." });
      }
      if (voter.authUserId) {
        throw new APIError("CONFLICT", {
          message: "Activation could not be completed with these details.",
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
