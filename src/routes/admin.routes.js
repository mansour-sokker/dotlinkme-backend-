const express = require('express');
const router = express.Router();

const { auth, isAdmin } = require('../middleware/auth');
const {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getAllCards,
  getCardByIdAdmin,
  updateCardAdmin,
  deleteCardAdmin,
  getOverviewStats,
} = require('../controllers/admin.controller');

// كل مسارات هذا الملف خاصة بالـ admin
router.use(auth, isAdmin);

// ===== Stats
// GET /api/admin/stats/overview
router.get('/stats/overview', getOverviewStats);

// ===== Users
// GET /api/admin/users
router.get('/users', getAllUsers);

// GET /api/admin/users/:id
router.get('/users/:id', getUserById);

// PUT /api/admin/users/:id
router.put('/users/:id', updateUser);

// DELETE /api/admin/users/:id
router.delete('/users/:id', deleteUser);

// ===== Cards
// GET /api/admin/cards
router.get('/cards', getAllCards);

// GET /api/admin/cards/:id
router.get('/cards/:id', getCardByIdAdmin);

// PUT /api/admin/cards/:id
router.put('/cards/:id', updateCardAdmin);

// DELETE /api/admin/cards/:id
router.delete('/cards/:id', deleteCardAdmin);

module.exports = router;
