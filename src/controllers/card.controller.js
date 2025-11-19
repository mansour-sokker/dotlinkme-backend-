const prisma = require('../prisma');

// Helpers
function isValidUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeString(value) {
  return typeof value === 'string' ? value.trim() : value;
}

// =======================
// POST /api/cards
// إنشاء كرت جديد للمستخدم الحالي
// =======================
exports.createCard = async (req, res) => {
  try {
    const userId = req.user.id;
    let { title, description, url, nfcId } = req.body;

    title = sanitizeString(title);
    description = sanitizeString(description);
    url = sanitizeString(url);
    nfcId = sanitizeString(nfcId);

    // Validation
    if (!title || title.length < 3) {
      return res.status(400).json({
        message: 'Title is required and must be at least 3 characters',
      });
    }

    if (!nfcId || nfcId.length < 3) {
      return res.status(400).json({
        message: 'nfcId is required and must be at least 3 characters',
      });
    }

    if (url && !isValidUrl(url)) {
      return res.status(400).json({
        message: 'If provided, url must be a valid http/https URL',
      });
    }

    // تأكد إن nfcId مش مستخدم
    const existing = await prisma.card.findUnique({
      where: { nfcId },
    });

    if (existing) {
      return res.status(400).json({
        message: 'This NFC ID is already used by another card',
      });
    }

    const card = await prisma.card.create({
      data: {
        title,
        description: description || null,
        url: url || null,
        nfcId,
        ownerId: userId,
      },
      select: {
        id: true,
        title: true,
        description: true,
        url: true,
        nfcId: true,
        isActive: true,
        createdAt: true,
      },
    });

    res.status(201).json({
      message: 'Card created',
      card,
    });
  } catch (err) {
    console.error('createCard error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// =======================
// GET /api/cards/my
// جلب كروت المستخدم الحالي
// =======================
exports.getMyCards = async (req, res) => {
  try {
    const userId = req.user.id;

    const cards = await prisma.card.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        description: true,
        url: true,
        nfcId: true,
        isActive: true,
        createdAt: true,
      },
    });

    res.json({ cards });
  } catch (err) {
    console.error('getMyCards error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// =======================
// PUT /api/cards/:id
// تعديل كرت (المستخدم أو الأدمن فقط)
// =======================
exports.updateMyCard = async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';
    const id = Number(req.params.id);

    let { title, description, url, nfcId, isActive } = req.body;

    title = sanitizeString(title);
    description = sanitizeString(description);
    url = sanitizeString(url);
    nfcId = sanitizeString(nfcId);

    const card = await prisma.card.findUnique({
      where: { id },
    });

    if (!card) {
      return res.status(404).json({ message: 'Card not found' });
    }

    // تحقق الملكية
    if (!isAdmin && card.ownerId !== userId) {
      return res.status(403).json({ message: 'Not allowed to edit this card' });
    }

    // Validation للحقول المرسلة فقط
    if (typeof title !== 'undefined') {
      if (!title || title.length < 3) {
        return res.status(400).json({
          message: 'Title, if provided, must be at least 3 characters',
        });
      }
    }

    if (typeof nfcId !== 'undefined') {
      if (!nfcId || nfcId.length < 3) {
        return res.status(400).json({
          message: 'nfcId, if provided, must be at least 3 characters',
        });
      }

      const existingNfc = await prisma.card.findUnique({
        where: { nfcId },
      });

      if (existingNfc && existingNfc.id !== card.id) {
        return res.status(400).json({
          message: 'This NFC ID is already used by another card',
        });
      }
    }

    if (typeof url !== 'undefined' && url) {
      if (!isValidUrl(url)) {
        return res.status(400).json({
          message: 'If provided, url must be a valid http/https URL',
        });
      }
    }

    const updated = await prisma.card.update({
      where: { id },
      data: {
        title: typeof title !== 'undefined' ? title : undefined,
        description: typeof description !== 'undefined' ? description : undefined,
        url: typeof url !== 'undefined' ? url : undefined,
        nfcId: typeof nfcId !== 'undefined' ? nfcId : undefined,
        isActive:
          typeof isActive !== 'undefined'
            ? Boolean(isActive)
            : undefined,
      },
      select: {
        id: true,
        title: true,
        description: true,
        url: true,
        nfcId: true,
        isActive: true,
        createdAt: true,
      },
    });

    res.json({
      message: 'Card updated',
      card: updated,
    });
  } catch (err) {
    console.error('updateMyCard error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// =======================
// DELETE /api/cards/:id
// حذف كرت (المستخدم أو الأدمن فقط)
// =======================
exports.deleteMyCard = async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';
    const id = Number(req.params.id);

    const card = await prisma.card.findUnique({
      where: { id },
    });

    if (!card) {
      return res.status(404).json({ message: 'Card not found' });
    }

    if (!isAdmin && card.ownerId !== userId) {
      return res.status(403).json({ message: 'Not allowed to delete this card' });
    }

    await prisma.card.delete({
      where: { id },
    });

    res.json({ message: 'Card deleted' });
  } catch (err) {
    console.error('deleteMyCard error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// =======================
// GET /api/cards/public/:nfcId
// عرض الكرت للناس (بدون تسجيل دخول) عن طريق nfcId
// =======================
exports.getPublicCard = async (req, res) => {
  try {
    const { nfcId } = req.params;

    const card = await prisma.card.findUnique({
      where: { nfcId },
      include: {
        owner: {
          select: {
            id: true,
            fullname: true,
            email: true,
            avatarUrl: true,
            coverUrl: true,
            instagram: true,
            whatsapp: true,
            linkedin: true,
            tiktok: true,
            website: true,
            github: true,
          },
        },
      },
    });

    if (!card || !card.isActive) {
      return res.status(404).json({ message: 'Card not found or inactive' });
    }

    res.json({ card });
  } catch (err) {
    console.error('getPublicCard error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
