// POST /api/auth/signup
// body: { firstName, secondName?, lastName, birthDate, email, password, confirmPassword }
exports.signup = async (req, res) => {
  try {
    let {
      firstName,
      secondName,
      lastName,
      birthDate,
      email,
      password,
      confirmPassword,
    } = req.body;

    firstName = firstName ? firstName.trim() : '';
    secondName = secondName ? secondName.trim() : '';
    lastName = lastName ? lastName.trim() : '';
    email = email ? email.trim().toLowerCase() : '';

    // 🔹 firstName إجباري
    if (!firstName || firstName.length < 2) {
      return res.status(400).json({
        message: 'First name is required and must be at least 2 characters',
      });
    }

    // 🔹 lastName إجباري
    if (!lastName || lastName.length < 2) {
      return res.status(400).json({
        message: 'Last name is required and must be at least 2 characters',
      });
    }

    // 🔹 birthDate إجباري
    if (!birthDate) {
      return res.status(400).json({
        message: 'birthDate is required (YYYY-MM-DD)',
      });
    }

    const parsedBirth = new Date(birthDate);
    if (isNaN(parsedBirth.getTime())) {
      return res.status(400).json({
        message: 'birthDate must be a valid date (e.g. 2000-05-15)',
      });
    }
    const birthDateValue = parsedBirth;

    // 🔹 الإيميل
    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: 'Valid email is required',
      });
    }

    // 🔹 قوة كلمة السر
    if (!isStrongPassword(password)) {
      return res.status(400).json({
        message:
          'Password must be at least 8 characters and include: lowercase, uppercase, number, and special character',
      });
    }

    // 🔹 تطابق كلمة السر والتأكيد
    if (password !== confirmPassword) {
      return res.status(400).json({
        message: 'Password and confirmPassword do not match',
      });
    }

    // 🔹 التأكد من عدم تكرار الإيميل
    const existing = await prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      return res.status(400).json({ message: 'Email already in use' });
    }

    // 🔹 تشفير الباسورد
    const hashedPassword = await bcrypt.hash(password, 10);

    // 🔹 إنشاء المستخدم
    const user = await prisma.user.create({
      data: {
        firstName,
        secondName: secondName || null,
        lastName,
        birthDate: birthDateValue,
        email,
        password: hashedPassword,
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
      },
    });

    const token = generateToken(user);

    res.status(201).json({
      message: 'Signup successful',
      token,
      user: {
        ...user,
        fullName: `${user.firstName} ${user.secondName ? user.secondName + ' ' : ''}${user.lastName}`,
      },
    });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
