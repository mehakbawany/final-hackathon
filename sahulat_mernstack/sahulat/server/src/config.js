import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sahulat',
  dbName: process.env.MONGO_DB || 'sahulat',
  // Import the data pack automatically when the database is empty (first run / fresh Atlas cluster)
  autoSeed: process.env.AUTO_SEED !== 'false',
  // Optional: lets you trigger POST /api/setup/reseed manually (header x-setup-key). Disabled when empty.
  setupKey: process.env.SETUP_KEY || '',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpires: '7d',
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean),
  adminInviteCode: process.env.ADMIN_INVITE_CODE || 'SAHULAT-ADMIN-2026',
  demoPassword: process.env.DEMO_PASSWORD || 'Sahulat@123',
  commissionRate: 0.1, // platform commission on completed paid jobs
  welcomeBonus: 5000, // simulated wallet credit for new customers
  lateCancelFee: 200, // PKR, home services cancelled < 2h before slot
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
};

if ((process.env.NODE_ENV === 'production' || process.env.VERCEL) && config.jwtSecret === 'dev-only-secret-change-me') {
  throw new Error('JWT_SECRET must be set in production');
}
