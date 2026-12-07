import http from 'http';
import app from './app.js';
import { config } from './config.js';
import { connectDB, describeDbError } from './db.js';
import { ensureSeeded } from './seed/ensureSeed.js';

/**
 * Local / traditional-host entry point (npm run dev | npm start).
 * Vercel does NOT use this file — it uses api/index.js, which exports the same Express app.
 * If MongoDB is down at start-up we keep retrying instead of crashing, so "connected later" just works.
 */
async function connectWithRetry() {
  for (let attempt = 1; ; attempt++) {
    try {
      await connectDB();
      await ensureSeeded();
      return;
    } catch (e) {
      console.error(`✗ MongoDB not ready (attempt ${attempt}): ${describeDbError(e)} — retrying in 5 s`);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

http.createServer(app).listen(config.port, () => console.log(`✓ Sahulat API on http://localhost:${config.port}`));
connectWithRetry();
