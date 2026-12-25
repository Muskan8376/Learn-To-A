const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');

const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth');
const indexRoutes = require('./routes/index');

const app = express();

// ─── Proxy (Nginx / AWS ALB) ─────────────────────────────
app.set('trust proxy', 1);

// ─── Security ────────────────────────────────────────────
const defaultOrigins = [
  'http://localhost:3000',
  'https://learn-to-a.vercel.app',
];
const envOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const allowedOrigins = [...new Set([...defaultOrigins, ...envOrigins])];

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));

// ─── Rate Limiting ───────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Try again later.' },
});
app.use('/api/', limiter);

// ─── Body Parsing ────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Logging ─────────────────────────────────────────────
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ─── Static Uploads ──────────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// ─── Health Check ────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

// ─── API Routes ──────────────────────────────────────────
app.use('/api', indexRoutes);
app.use('/api/auth', authRoutes);

// ─── Phase 3: AI Processing ──────────────────────────────
app.use('/api/materials',   require('./routes/materials'));
app.use('/api/flashcards',  require('./routes/flashcards'));

// ─── Phase 4: Marketplace & Payments ─────────────────────
app.use('/api/marketplace', require('./routes/marketplace'));

// ─── Phase 5: Communities ────────────────────────────────
app.use('/api/communities', require('./routes/communities'));

// Future phase routes (uncomment as you build them)
// app.use('/api/live',        require('./routes/live'));

// ─── 404 Handler ─────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});

// ─── Global Error Handler ────────────────────────────────
app.use(errorHandler);

module.exports = app;
