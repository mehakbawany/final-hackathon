// Vercel serverless entry: every /api/* request is rewritten here (see vercel.json).
// The Express app connects to MongoDB itself (cached across invocations) — see src/app.js.
import app from '../src/app.js';

export default app;
