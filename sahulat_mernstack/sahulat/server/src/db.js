import mongoose from 'mongoose';
import { config } from './config.js';

/**
 * One cached MongoDB connection, safe for both:
 *  - a normal long-running server (npm run dev / start)
 *  - Vercel serverless functions (each cold start reuses the same promise, warm calls reuse the socket)
 */
const g = globalThis;
g.__sahulatMongo ||= { promise: null };

// Atlas URIs often have no database name (".../?retryWrites=true"), which silently uses the "test" db.
// Force "sahulat" in that case so the app, the seed script and Atlas Data Explorer all look at the same place.
const hasDbInUri = (uri) => /^mongodb(\+srv)?:\/\/[^/]+\/[^/?]+/.test(uri);

export function connectDB() {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose);
  if (!g.__sahulatMongo.promise) {
    mongoose.set('strictQuery', true);
    g.__sahulatMongo.promise = mongoose
      .connect(config.mongoUri, {
        dbName: hasDbInUri(config.mongoUri) ? undefined : config.dbName,
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 5,
      })
      .then((m) => {
        console.log(`✓ MongoDB connected (db: ${m.connection.name})`);
        return m;
      })
      .catch((e) => {
        g.__sahulatMongo.promise = null; // allow the next request to retry instead of staying broken
        throw e;
      });
  }
  return g.__sahulatMongo.promise;
}

export function describeDbError(e) {
  const m = String(e?.message || e);
  if (/ECONNREFUSED/.test(m)) return 'MongoDB refused the connection. Is MongoDB running, and is MONGO_URI correct?';
  if (/bad auth|Authentication failed/i.test(m)) return 'MongoDB login failed. Check the username/password in MONGO_URI (special characters in the password must be URL-encoded).';
  if (/ENOTFOUND|querySrv/i.test(m)) return 'Cannot find the MongoDB host. Check MONGO_URI (copy it again from Atlas → Connect).';
  if (/Server selection timed out|ReplicaSetNoPrimary|MongoServerSelectionError/i.test(m)) {
    return 'Cannot reach MongoDB. On Atlas go to Network Access and allow 0.0.0.0/0 (Vercel has no fixed IP), then retry.';
  }
  return m;
}
