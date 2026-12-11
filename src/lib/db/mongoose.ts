import dns from "node:dns";
import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

const globalForMongoose = globalThis as typeof globalThis & {
  __prakritiMongooseCache?: MongooseCache;
};

const cache: MongooseCache = globalForMongoose.__prakritiMongooseCache ?? {
  conn: null,
  promise: null,
};

globalForMongoose.__prakritiMongooseCache = cache;

function ensureReliableSrvDns() {
  try {
    const servers = dns.getServers();
    if (
      servers.length === 0 ||
      servers.every((s) => s.startsWith("127.") || s === "::1")
    ) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
    }
  } catch {
    // Ignore environments where dns.setServers is restricted
  }
}

/**
 * Establishes and caches a server-side Mongoose connection to MongoDB Atlas.
 * Never exposes connection strings or credentials in logs or errors.
 */
export async function connectToDatabase(): Promise<typeof mongoose> {
  if (typeof window !== "undefined") {
    throw new Error("Database connection is strictly server-side.");
  }

  if (cache.conn) {
    return cache.conn;
  }

  const uri = process.env.MONGODB_URI?.trim();
  if (!uri || uri.includes("<db_username>") || uri.includes("<db_password>")) {
    throw new Error(
      "MONGODB_URI is missing or still contains template placeholders."
    );
  }

  if (!cache.promise) {
    mongoose.set("strictQuery", true);
    mongoose.set("sanitizeFilter", true);
    ensureReliableSrvDns();

    const connectAttempt = () =>
      mongoose.connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10,
        minPoolSize: 0,
        serverSelectionTimeoutMS: 8000,
      });

    cache.promise = connectAttempt().catch(async (err: unknown) => {
      const rawMsg =
        err instanceof Error ? err.message : "Unknown MongoDB error";

      // Retry once with public DNS resolvers if local stub resolver refuses SRV lookups
      if (rawMsg.includes("querySrv ECONNREFUSED")) {
        try {
          dns.setServers(["8.8.8.8", "1.1.1.1"]);
          return await connectAttempt();
        } catch (retryErr: unknown) {
          cache.promise = null;
          const retryMsg =
            retryErr instanceof Error ? retryErr.message : "Retry failed";
          const safeRetryMsg = retryMsg.replace(
            /mongodb(\+srv)?:\/\/[^@]+@/gi,
            "mongodb://[redacted]@"
          );
          throw new Error(`MongoDB connection failed: ${safeRetryMsg}`);
        }
      }

      cache.promise = null;
      const safeMsg = rawMsg.replace(
        /mongodb(\+srv)?:\/\/[^@]+@/gi,
        "mongodb://[redacted]@"
      );
      throw new Error(`MongoDB connection failed: ${safeMsg}`);
    });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}
