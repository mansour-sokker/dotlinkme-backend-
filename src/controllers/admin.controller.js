const prisma = require('../prisma');

// =====================
// Users Admin
// =====================

// GET /api/admin/users
exports.getAllUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        fullname: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ users });
  } catch (err) {
    console.error('Get all users error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/admin/users/:id
exports.getUserById = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        fullname: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json({ user });
  } catch (err) {
    console.error('Get user by id error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/admin/users/:id
exports.updateUser = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { fullname, email, role } = req.body;

    if (role && !['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role value' });
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        fullname,
        email,
        role,
      },
      select: {
        id: true,
        fullname: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    res.json({ message: 'User updated', user });
  } catch (err) {
    console.error('Update user error:', err);

    if (err.code === 'P2025') {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/admin/users/:id
exports.deleteUser = async (req, res) => {
  try {
    const id = Number(req.params.id);

    await prisma.user.delete({
      where: { id },
    });

    res.json({ message: 'User deleted' });
  } catch (err) {
    console.error('Delete user error:', err);

    if (err.code === 'P2025') {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(500).json({ message: 'Server error' });
  }
};

// =====================
// Cards Admin
// =====================

// GET /api/admin/cards
exports.getAllCards = async (req, res) => {
  try {
    const { ownerId, isActive, search } = req.query;

    const where = {};

    if (ownerId) {
      where.ownerId = Number(ownerId);
    }

    if (typeof isActive !== 'undefined') {
      where.isActive = isActive === 'true';
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
        { nfcId: { contains: search } },
      ];
    }

    const cards = await prisma.card.findMany({
      where,
      include: {
        owner: {
          select: {
            id: true,
            fullname: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ cards });
  } catch (err) {
    console.error('Get all cards error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/admin/cards/:id
exports.getCardByIdAdmin = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const card = await prisma.card.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            fullname: true,
            email: true,
          },
        },
      },
    });

    if (!card) {
      return res.status(404).json({ message: 'Card not found' });
    }

    res.json({ card });
  } catch (err) {
    console.error('Get card by id (admin) error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/admin/cards/:id
exports.updateCardAdmin = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { title, description, url, isActive, ownerId } = req.body;

    const data = {};

    if (typeof title !== 'undefined') data.title = title;
    if (typeof description !== 'undefined') data.description = description;
    if (typeof url !== 'undefined') data.url = url;
    if (typeof isActive !== 'undefined') data.isActive = isActive;
    if (typeof ownerId !== 'undefined') data.ownerId = Number(ownerId);

    const card = await prisma.card.update({
      where: { id },
      data,
      include: {
        owner: {
          select: {
            id: true,
            fullname: true,
            email: true,
          },
        },
      },
    });

    res.json({ message: 'Card updated', card });
  } catch (err) {
    console.error('Update card (admin) error:', err);

    if (err.code === 'P2025') {
      return res.status(404).json({ message: 'Card not found' });
    }

    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/admin/cards/:id
exports.deleteCardAdmin = async (req, res) => {
  try {
    const id = Number(req.params.id);

    await prisma.card.delete({
      where: { id },
    });

    res.json({ message: 'Card deleted' });
  } catch (err) {
    console.error('Delete card (admin) error:', err);

    if (err.code === 'P2025') {
      return res.status(404).json({ message: 'Card not found' });
    }

    res.status(500).json({ message: 'Server error' });
  }
};

// =====================
// Stats / Dashboard
// =====================

// GET /api/admin/stats/overview
exports.getOverviewStats = async (req, res) => {
  try {
    const [totalUsers, totalCards, activeCards, inactiveCards] = await Promise.all([
      prisma.user.count(),
      prisma.card.count(),
      prisma.card.count({ where: { isActive: true } }),
      prisma.card.count({ where: { isActive: false } }),
    ]);

    res.json({
      totalUsers,
      totalCards,
      activeCards,
      inactiveCards,
    });
  } catch (err) {
    console.error('Overview stats error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
