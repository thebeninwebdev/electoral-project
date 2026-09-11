import { loadEnvConfig } from "@next/env";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth/minimal";
import { admin } from "better-auth/plugins";
import { MongoClient } from "mongodb";

loadEnvConfig(process.cwd());

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB ?? "electoral_voting";
const name = process.env.ADMIN_NAME;
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

if (!uri || !name || !email || !password) {
  throw new Error("MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be configured.");
}
if (password === "change-this-local-admin-password" || password.length < 12) {
  throw new Error("Set ADMIN_PASSWORD to a unique password with at least 12 characters before seeding.");
}

async function main() {
  const client = new MongoClient(uri!);
  await client.connect();

  try {
  const auth = betterAuth({
    database: mongodbAdapter(client.db(databaseName), { client, transaction: false }),
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    user: { modelName: "users" },
    session: { modelName: "sessions" },
    account: { modelName: "accounts" },
    verification: { modelName: "verifications" },
    plugins: [admin()],
  });

  await auth.api.createUser({ body: { name: name!, email: email!, password: password!, role: "admin" } });
    console.log(`Created administrator: ${email}`);
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
