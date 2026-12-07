/**
 * CLI:  npm run seed
 * Wipes the Sahulat collections and re-imports the data pack + demo accounts.
 */
import mongoose from 'mongoose';
import { config } from '../config.js';
import { connectDB, describeDbError } from '../db.js';
import { seedDatabase } from './seedData.js';

try {
  await connectDB();
  const s = await seedDatabase();
  await mongoose.connection.collection('_sahulat_meta').deleteOne({ _id: 'seed-lock' }).catch(() => {});
  console.log('\nDemo accounts (password: ' + config.demoPassword + ')');
  console.log('  Customer : customer@sahulat.pk   (Areeba Memon, wallet Rs 25,000)');
  console.log('  Provider : provider@sahulat.pk   (' + s.demoProvider + ', verified)');
  console.log('  Pending  : newprovider@sahulat.pk (application awaiting admin approval)');
  console.log('  Admin    : admin@sahulat.pk');
  await mongoose.disconnect();
} catch (e) {
  console.error('\n✗ Seed failed:', describeDbError(e));
  if (e?.stack && !/MongoServerSelection/.test(String(e))) console.error(e.stack);
  process.exit(1);
}
