const express = require('express');
const router = express.Router();

const multer = require('multer');
const path = require('path');

const { auth } = require('../middleware/auth');
const { 
  getMe, 
  getMyDashboard, 
  updateMe,
  changePassword,
  uploadAvatar,
  uploadCover
} = require('../controllers/user.controller');

// ==============================
// إعداد تخزين ملفات Avatar
// ==============================
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', '..', 'uploads', 'avatars'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `avatar_${req.user.id}_${Date.now()}${ext}`);
  },
});

// ==============================
// إعداد تخزين ملفات Cover
// ==============================
const coverStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', '..', 'uploads', 'covers'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `cover_${req.user.id}_${Date.now()}${ext}`);
  },
});

const uploadAvatarMulter = multer({ storage: avatarStorage });
const uploadCoverMulter = multer({ storage: coverStorage });

// جميع المسارات تتطلب تسجيل دخول
router.use(auth);

// ==============================
// User Routes
// ==============================

// GET /api/user/me
router.get('/me', getMe);

// GET /api/user/dashboard
router.get('/dashboard', getMyDashboard);

// PUT /api/user/me
router.put('/me', updateMe);

// PUT /api/user/change-password
router.put('/change-password', changePassword);

// ==============================
// رفع الصور
// ==============================

// POST /api/user/avatar
router.post(
  '/avatar',
  uploadAvatarMulter.single('avatar'),
  uploadAvatar
);

// POST /api/user/cover
router.post(
  '/cover',
  uploadCoverMulter.single('cover'),
  uploadCover
);

module.exports = router;
