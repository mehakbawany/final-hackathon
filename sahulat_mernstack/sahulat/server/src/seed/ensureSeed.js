import mongoose from 'mongoose';
import { config } from '../config.js';
import User from '../models/User.js';
import Service from '../models/Service.js';
import Provider from '../models/Provider.js';
import { seedDatabase } from './seedData.js';

/**
 * Self-healing database. If MongoDB is connected but the data pack was never imported
 * (empty providers, demo accounts missing), import it automatically.
 * Safe on serverless: a lock document makes sure only one instance seeds at a time.
 */
const g = globalThis;
g.__sahulatSeed ||= { checkedAt: 0, running: null };

const meta = () => mongoose.connection.collection('_sahulat_meta'); // not touched by the seed's deleteMany()

export async function isSeeded() {
  const [services, providers, demo] = await Promise.all([
    Service.estimatedDocumentCount(),
    Provider.estimatedDocumentCount(),
    User.exists({ email: 'customer@sahulat.pk' }),
  ]);
  return services > 0 && providers > 0 && Boolean(demo);
}

export async function runSeedWithLock({ force = false } = {}) {
  if (g.__sahulatSeed.running) return g.__sahulatSeed.running;
  g.__sahulatSeed.running = (async () => {
    const staleBefore = new Date(Date.now() - 5 * 60 * 1000);
    // Acquire lock (or take over a lock older than 5 minutes = crashed seed)
    const got = await meta().findOneAndUpdate(
      { _id: 'seed-lock', $or: [{ at: { $lt: staleBefore } }, { at: { $exists: false } }] },
      { $set: { at: new Date() } },
      { upsert: false, returnDocument: 'after' }
    ).catch(() => null);
    let locked = Boolean(got);
    if (!locked) {
      try {
        await meta().insertOne({ _id: 'seed-lock', at: new Date() });
        locked = true;
      } catch {
        locked = false; // somebody else is seeding right now
      }
    }
    if (!locked) {
      // Wait for the other instance to finish (max ~50 s)
      for (let i = 0; i < 25; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        if (await isSeeded()) return { waited: true };
      }
      throw new Error('Database is still being set up. Please retry in a minute.');
    }
    try {
      if (!force && (await isSeeded())) return { skipped: true };
      console.log('⚙  Database is empty or incomplete — importing the Sahulat data pack (first run only)…');
      const summary = await seedDatabase({ log: console.log });
      await meta().updateOne({ _id: 'seeded' }, { $set: { at: new Date(), summary } }, { upsert: true });
      return summary;
    } finally {
      await meta().deleteOne({ _id: 'seed-lock' }).catch(() => {});
    }
  })().finally(() => {
    g.__sahulatSeed.running = null;
  });
  return g.__sahulatSeed.running;
}

/** Called on every request (cheap: a 3-count check at most once per 60 s per warm instance). */
export async function ensureSeeded() {
  if (!config.autoSeed) return;
  const now = Date.now();
  if (g.__sahulatSeed.ok && now - g.__sahulatSeed.checkedAt < 60_000) return;
  if (!(await isSeeded())) await runSeedWithLock();
  g.__sahulatSeed.ok = true;
  g.__sahulatSeed.checkedAt = now;
}
