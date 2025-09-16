import express from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- Basic config (override via env) ---
const PORT = process.env.PORT || 8080;                  // Cloud Run listens on 8080
const STATIC_DIR = process.env.STATIC_DIR || 'public';  // static assets directory
const ORIGIN = process.env.CORS_ORIGIN || '*';          // set to your domain in production
const SPA_FALLBACK = process.env.SPA_FALLBACK !== 'false'; // SPA index.html fallback enabled by default

const app = express();
app.set('trust proxy', true);
app.set('etag', 'strong');

// Security headers (CSP disabled by default; customize if needed)
app.use(helmet({ contentSecurityPolicy: false }));

// CORS / compression
app.use(cors({ origin: ORIGIN }));
app.use(compression());

// Static files + cache headers
app.use(express.static(path.join(__dirname, STATIC_DIR), {
  setHeaders: (res, filePath) => {
    if (/\.(?:js|css|png|jpe?g|gif|svg|ico|webp|woff2?|ttf|otf|mp4|webm)$/.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else {
      res.setHeader('Cache-Control', 'no-cache');
    }
  },
}));

// Health checks
app.get(['/healthz', '/ping'], (req, res) => {
  res.status(200).json({ ok: true, ts: Date.now() });
});

// SPA fallback: return index.html for unknown routes (excluding asset-like paths)
if (SPA_FALLBACK) {
  app.get('*', (req, res) => {
    if (path.extname(req.path)) return res.status(404).end();
    res.sendFile(path.join(__dirname, STATIC_DIR, 'index.html'));
  });
}

// Start server
app.listen(PORT, () => {
  console.log(`Static site running on 0.0.0.0:${PORT} (dir: ${STATIC_DIR})`);
});
