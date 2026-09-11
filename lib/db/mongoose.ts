import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB ?? "electoral_voting";
if (!uri) throw new Error("MONGODB_URI is not configured.");

const globalMongoose = globalThis as typeof globalThis & { mongooseConnection?: Promise<typeof mongoose> };

export function connectMongoose() {
  if (!globalMongoose.mongooseConnection) {
    globalMongoose.mongooseConnection = mongoose
      .connect(uri!, { dbName: databaseName, serverSelectionTimeoutMS: 5000 })
      .catch((error) => {
        // A transient DNS or network failure must not poison all later requests.
        globalMongoose.mongooseConnection = undefined;
        throw error;
      });
  }
  return globalMongoose.mongooseConnection;
}
