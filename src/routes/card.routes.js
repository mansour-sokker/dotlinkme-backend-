const express = require('express');
const router = express.Router();

const { auth } = require('../middleware/auth');
const {
  createCard,
  getMyCards,
  updateMyCard,
  deleteMyCard,
  getPublicCard,
} = require('../controllers/card.controller');

// Public route (ما يحتاج توكن)
// GET /api/cards/public/:nfcId
router.get('/public/:nfcId', getPublicCard);

// كل المسارات اللي تحت تحتاج تسجيل دخول
router.use(auth);

// POST /api/cards
router.post('/', createCard);

// GET /api/cards/my
router.get('/my', getMyCards);

// PUT /api/cards/:id
router.put('/:id', updateMyCard);

// DELETE /api/cards/:id
router.delete('/:id', deleteMyCard);

module.exports = router;
