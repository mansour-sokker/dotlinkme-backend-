const prisma = require('../prisma');
const bcrypt = require('bcryptjs');

// دالة مساعدة لاسم كامل
function buildFullName(user) {
  return `${user.firstName} ${user.secondName ? user.secondName + ' ' : ''}${user.lastName}`;
}

// GET /api/user/me
exports.getMe = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        secondName: true,
        lastName: true,
        birthDate: true,
        email: true,
        role: true,
        createdAt: true,
        avatarUrl: true,
        coverUrl: true,
        instagram: true,
        whatsapp: true,
        linkedin: true,
        tiktok: true,
        website: true,
        github: true,
      },
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      user: {
        ...user,
        fullName: buildFullName(user),
      },
    });
  } catch (err) {
    console.error('GetMe error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/user/dashboard
exports.getMyDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    const [user, totalCards, activeCards, inactiveCards, cards] =
      await Promise.all([
        prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            firstName: true,
            secondName: true,
            lastName: true,
            birthDate: true,
            email: true,
            role: true,
            createdAt: true,
            avatarUrl: true,
            coverUrl: true,
            instagram: true,
            whatsapp: true,
            linkedin: true,
            tiktok: true,
            website: true,
            github: true,
          },
        }),
        prisma.card.count({ where: { ownerId: userId } }),
        prisma.card.count({ where: { ownerId: userId, isActive: true } }),
        prisma.card.count({ where: { ownerId: userId, isActive: false } }),
        prisma.card.findMany({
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
        }),
      ]);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      user: {
        ...user,
        fullName: buildFullName(user),
      },
      stats: {
        totalCards,
        activeCards,
        inactiveCards,
      },
      cards,
    });
  } catch (err) {
    console.error('getMyDashboard error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/user/me
// تعديل بيانات المستخدم (الاسم، الإيميل، تاريخ الميلاد، الصور، السوشال)
exports.updateMe = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      firstName,
      secondName,
      lastName,
      birthDate,
      email,
      avatarUrl,
      coverUrl,
      instagram,
      whatsapp,
      linkedin,
      tiktok,
      website,
      github,
    } = req.body;

    if (
      !firstName &&
      !secondName &&
      !lastName &&
      !birthDate &&
      !email &&
      !avatarUrl &&
      !coverUrl &&
      !instagram &&
      !whatsapp &&
      !linkedin &&
      !tiktok &&
      !website &&
      !github
    ) {
      return res.status(400).json({
        message: 'Nothing to update. Send at least one field.',
      });
    }

    // فحص الإيميل
    if (email) {
      const existing = await prisma.user.findUnique({
        where: { email },
      });

      if (existing && existing.id !== userId) {
        return res.status(400).json({ message: 'Email already in use' });
      }
    }

    let birthDateValue;
    if (typeof birthDate !== 'undefined') {
      if (birthDate === null || birthDate === '') {
        birthDateValue = null;
      } else {
        const parsed = new Date(birthDate);
        if (isNaN(parsed.getTime())) {
          return res.status(400).json({
            message: 'birthDate must be a valid date (e.g. 2000-05-15)',
          });
        }
        birthDateValue = parsed;
      }
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        firstName: firstName || undefined,
        secondName: typeof secondName !== 'undefined' ? secondName : undefined,
        lastName: lastName || undefined,
        birthDate: typeof birthDate !== 'undefined' ? birthDateValue : undefined,
        email: email || undefined,
        avatarUrl: avatarUrl || undefined,
        coverUrl: coverUrl || undefined,
        instagram: instagram || undefined,
        whatsapp: whatsapp || undefined,
        linkedin: linkedin || undefined,
        tiktok: tiktok || undefined,
        website: website || undefined,
        github: github || undefined,
      },
      select: {
        id: true,
        firstName: true,
        secondName: true,
        lastName: true,
        birthDate: true,
        email: true,
        role: true,
        createdAt: true,
        avatarUrl: true,
        coverUrl: true,
        instagram: true,
        whatsapp: true,
        linkedin: true,
        tiktok: true,
        website: true,
        github: true,
      },
    });

    res.json({
      message: 'Profile updated',
      user: {
        ...updated,
        fullName: buildFullName(updated),
      },
    });
  } catch (err) {
    console.error('updateMe error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/user/change-password
exports.changePassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword, confirmNewPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      return res.status(400).json({
        message: 'currentPassword, newPassword, confirmNewPassword are required',
      });
    }

    const isStrongPassword = (password) => {
      if (!password || password.length < 8) return false;
      const hasLower = /[a-z]/.test(password);
      const hasUpper = /[A-Z]/.test(password);
      const hasDigit = /[0-9]/.test(password);
      const hasSpecial = /[^A-Za-z0-9]/.test(password);
      return hasLower && hasUpper && hasDigit && hasSpecial;
    };

    if (!isStrongPassword(newPassword)) {
      return res.status(400).json({
        message:
          'New password must be at least 8 characters and include: lowercase, uppercase, number, and special character',
      });
    }

    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({
        message: 'New password and confirmation do not match',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: userId },
      data: {
        password: hashed,
      },
    });

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    console.error('changePassword error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/user/avatar
exports.uploadAvatar = async (req, res) => {
  try {
    const userId = req.user.id;

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const filePath = `/uploads/avatars/${req.file.filename}`;
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const fullUrl = `${baseUrl}${filePath}`;

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        avatarUrl: fullUrl,
      },
      select: {
        id: true,
        firstName: true,
        secondName: true,
        lastName: true,
        birthDate: true,
        email: true,
        role: true,
        createdAt: true,
        avatarUrl: true,
        coverUrl: true,
        instagram: true,
        whatsapp: true,
        linkedin: true,
        tiktok: true,
        website: true,
        github: true,
      },
    });

    res.json({
      message: 'Avatar uploaded successfully',
      user: {
        ...updated,
        fullName: buildFullName(updated),
      },
    });
  } catch (err) {
    console.error('uploadAvatar error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/user/cover
exports.uploadCover = async (req, res) => {
  try {
    const userId = req.user.id;

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const filePath = `/uploads/covers/${req.file.filename}`;
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const fullUrl = `${baseUrl}${filePath}`;

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        coverUrl: fullUrl,
      },
      select: {
        id: true,
        firstName: true,
        secondName: true,
        lastName: true,
        birthDate: true,
        email: true,
        role: true,
        createdAt: true,
        avatarUrl: true,
        coverUrl: true,
        instagram: true,
        whatsapp: true,
        linkedin: true,
        tiktok: true,
        website: true,
        github: true,
      },
    });

    res.json({
      message: 'Cover uploaded successfully',
      user: {
        ...updated,
        fullName: buildFullName(updated),
      },
    });
  } catch (err) {
    console.error('uploadCover error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
