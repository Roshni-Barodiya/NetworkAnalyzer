/**
 * NetSentinel Backend Server
 * Express + Socket.io + MongoDB
 * 
 * Data flow: Python Sniffer → POST /api/packets/ingest → MongoDB → Socket.io → React
 */

require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const logger = require('./utils/logger');

// Route imports
const trafficRoutes = require('./routes/traffic');
const alertRoutes = require('./routes/alerts');
const statsRoutes = require('./routes/stats');
const packetIngestRoutes = require('./routes/packetIngest');
const authRoutes = require('./routes/auth');

const app = express();
const httpServer = http.createServer(app);

// ─── Socket.io Setup ─────────────────────────────────────────────────────────
const io = new Server(httpServer, {
  cors: {
    origin: process.env.NODE_ENV === 'production'
      ? 'https://your-domain.com'
      : ['http://localhost:5173', 'http://localhost:3000'],
    methods: ['GET', 'POST'],
  },
});

// Attach io to app so routes can emit events
app.set('io', io);

// ─── Security Middleware ──────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? 'https://your-domain.com'
    : ['http://localhost:5173', 'http://localhost:3000'],
}));

// Rate limiting: 100 requests per 15 minutes per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please slow down.' },
});
app.use('/api/', limiter);

// Sniffer ingest gets a higher limit (it sends packets continuously)
const snifferLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 2000,
  message: { error: 'Sniffer rate limit exceeded.' },
});
app.use('/api/packets/ingest', snifferLimiter);

// ─── General Middleware ───────────────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined', { stream: { write: msg => logger.info(msg.trim()) } }));

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/traffic', trafficRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/packets', packetIngestRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

// ─── Error Handler ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  logger.error(`${err.status || 500} - ${err.message} - ${req.originalUrl}`);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
});

// ─── Socket.io Events ────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}`);

  socket.on('subscribe:traffic', () => socket.join('traffic'));
  socket.on('subscribe:alerts', () => socket.join('alerts'));

  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });
});

// ─── Database & Server Start ──────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;

mongoose
  .connect(process.env.MONGO_URI || 'mongodb://localhost:27017/netsentinel')
  .then(() => {
    logger.info('✅ MongoDB connected');
    httpServer.listen(PORT, () => {
      logger.info(`🚀 NetSentinel backend running on port ${PORT}`);
    });
  })
  .catch((err) => {
    logger.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });

module.exports = { app, io };
