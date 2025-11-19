const express = require('express');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

require('dotenv').config();

const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const cardRoutes = require('./routes/card.routes');
const userRoutes = require('./routes/user.routes');

const app = express();

// Middlewares عامة
app.use(cors());
app.use(express.json());
app.use(helmet());

// لتقديم ملفات الصور (avatar, cover) بشكل مباشر
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Rate limit لمسارات auth (يخفف محاولات التخمين)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 دقيقة
  max: 20, // 20 طلب لكل IP في الـ 15 دقيقة
  message: {
    message: 'Too many requests from this IP, please try again later.',
  },
});

// Test route
app.get('/', (req, res) => {
  res.json({ message: 'LinkMe API is running 🚀' });
});

// Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/cards', cardRoutes);
app.use('/api/user', userRoutes);

// 404 handler لأي Route مش موجود
app.use((req, res, next) => {
  res.status(404).json({
    message: 'Route not found',
    path: req.originalUrl,
    method: req.method,
  });
});

// Error handler مركزي
app.use((err, req, res, next) => {
  console.error('🔥 Unhandled error:', err);

  if (res.headersSent) {
    return next(err);
  }

  const status = err.status || 500;

  res.status(status).json({
    message: err.message || 'Server error',
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
