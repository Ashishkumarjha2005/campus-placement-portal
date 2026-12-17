const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const generateToken = require('../utils/generateToken');

// @route  POST /api/auth/register
// @access Public
const register = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { name, email, password, role, phone, profile } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ success: false, message: 'Name, email, password and role are required' });
    }
    if (!['student', 'recruiter', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const existing = await client.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    await client.query('BEGIN');

    const hashedPassword = await bcrypt.hash(password, 10);
    const userResult = await client.query(
      `INSERT INTO users (name, email, password, role, phone)
       VALUES ($1,$2,$3,$4,$5) RETURNING id, name, email, role, created_at`,
      [name, email.toLowerCase(), hashedPassword, role, phone || null]
    );
    const user = userResult.rows[0];

    if (role === 'student') {
      await client.query(
        `INSERT INTO student_profiles (user_id, roll_number, branch, degree, graduation_year, cgpa)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [
          user.id,
          profile?.rollNumber || null,
          profile?.branch || null,
          profile?.degree || null,
          profile?.graduationYear || null,
          profile?.cgpa || null,
        ]
      );
    } else if (role === 'recruiter') {
      if (!profile?.companyName) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, message: 'Company name is required for recruiters' });
      }
      await client.query(
        `INSERT INTO recruiter_profiles (user_id, company_name, company_website, industry, designation)
         VALUES ($1,$2,$3,$4,$5)`,
        [user.id, profile.companyName, profile?.companyWebsite || null, profile?.industry || null, profile?.designation || null]
      );
    }

    await client.query('COMMIT');

    const token = generateToken(user.id, user.role);
    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

// @route  POST /api/auth/login
// @access Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Account deactivated. Contact placement office.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = generateToken(user.id, user.role);
    delete user.password;

    res.json({ success: true, message: 'Login successful', token, user });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/auth/me
// @access Private
const getMe = async (req, res, next) => {
  try {
    const baseResult = await pool.query(
      'SELECT id, name, email, role, phone, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    const user = baseResult.rows[0];

    if (user.role === 'student') {
      const profileResult = await pool.query('SELECT * FROM student_profiles WHERE user_id = $1', [user.id]);
      user.profile = profileResult.rows[0] || null;
    } else if (user.role === 'recruiter') {
      const profileResult = await pool.query('SELECT * FROM recruiter_profiles WHERE user_id = $1', [user.id]);
      user.profile = profileResult.rows[0] || null;
    }

    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe };
