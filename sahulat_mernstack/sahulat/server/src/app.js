import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config.js';
import routes from './routes/index.js';
import { UPLOAD_DIR } from './middleware/upload.js';
import { errorHandler, notFound } from './middleware/error.js';
import { connectDB, describeDbError } from './db.js';
import { ensureSeeded } from './seed/ensureSeed.js';

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: config.clientUrl, credentials: true, exposedHeaders: ['Content-Disposition'] }));
app.use(express.json({ limit: '1mb' }));
if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) app.use(morgan('dev'));

app.get('/', (_q, s) => s.json({ name: 'Sahulat API', ok: true, docs: '/api/health' }));

// Make sure MongoDB is connected (and the data pack imported) before any API route runs.
// On a long-running server this is instant after the first call; on Vercel it reuses the cached connection.
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    if (req.path !== '/health') await ensureSeeded();
    next();
  } catch (e) {
    console.error('DB setup failed:', e.message);
    res.status(503).json({ message: describeDbError(e) });
  }
});

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' })); // local development only
app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

export default app;
