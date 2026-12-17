const pool = require('../config/db');

// @route  GET /api/users  (admin only) - list & search users
const getUsers = async (req, res, next) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;
    const conditions = [];
    const values = [];
    let idx = 1;

    if (role) {
      conditions.push(`role = $${idx++}`);
      values.push(role);
    }
    if (search) {
      conditions.push(`(name ILIKE $${idx} OR email ILIKE $${idx})`);
      values.push(`%${search}%`);
      idx++;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (Number(page) - 1) * Number(limit);

    const countResult = await pool.query(`SELECT COUNT(*) FROM users ${whereClause}`, values);
    const total = parseInt(countResult.rows[0].count, 10);

    values.push(limit, offset);
    const result = await pool.query(
      `SELECT id, name, email, role, phone, is_active, created_at FROM users
       ${whereClause} ORDER BY created_at DESC LIMIT $${idx++} OFFSET $${idx++}`,
      values
    );

    res.json({
      success: true,
      users: result.rows,
      pagination: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @route  PUT /api/users/profile  - update own profile (student or recruiter)
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, profile } = req.body;

    if (name || phone) {
      await pool.query(
        `UPDATE users SET name = COALESCE($1, name), phone = COALESCE($2, phone), updated_at = NOW() WHERE id = $3`,
        [name || null, phone || null, req.user.id]
      );
    }

    if (req.user.role === 'student' && profile) {
      const existing = await pool.query('SELECT * FROM student_profiles WHERE user_id = $1', [req.user.id]);
      if (existing.rows.length === 0) {
        await pool.query(
          `INSERT INTO student_profiles (user_id, roll_number, branch, degree, graduation_year, cgpa, skills, resume_url, linkedin_url, github_url, backlog_count)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [
            req.user.id, profile.rollNumber || null, profile.branch || null, profile.degree || null,
            profile.graduationYear || null, profile.cgpa || null, profile.skills || [],
            profile.resumeUrl || null, profile.linkedinUrl || null, profile.githubUrl || null,
            profile.backlogCount || 0,
          ]
        );
      } else {
        const p = existing.rows[0];
        await pool.query(
          `UPDATE student_profiles SET roll_number=$1, branch=$2, degree=$3, graduation_year=$4, cgpa=$5,
           skills=$6, resume_url=$7, linkedin_url=$8, github_url=$9, backlog_count=$10, updated_at=NOW()
           WHERE user_id=$11`,
          [
            profile.rollNumber ?? p.roll_number, profile.branch ?? p.branch, profile.degree ?? p.degree,
            profile.graduationYear ?? p.graduation_year, profile.cgpa ?? p.cgpa,
            profile.skills ?? p.skills, profile.resumeUrl ?? p.resume_url,
            profile.linkedinUrl ?? p.linkedin_url, profile.githubUrl ?? p.github_url,
            profile.backlogCount ?? p.backlog_count, req.user.id,
          ]
        );
      }
    } else if (req.user.role === 'recruiter' && profile) {
      const existing = await pool.query('SELECT * FROM recruiter_profiles WHERE user_id = $1', [req.user.id]);
      if (existing.rows.length === 0) {
        await pool.query(
          `INSERT INTO recruiter_profiles (user_id, company_name, company_website, industry, designation)
           VALUES ($1,$2,$3,$4,$5)`,
          [req.user.id, profile.companyName || 'N/A', profile.companyWebsite || null, profile.industry || null, profile.designation || null]
        );
      } else {
        const p = existing.rows[0];
        await pool.query(
          `UPDATE recruiter_profiles SET company_name=$1, company_website=$2, industry=$3, designation=$4, updated_at=NOW()
           WHERE user_id=$5`,
          [
            profile.companyName ?? p.company_name, profile.companyWebsite ?? p.company_website,
            profile.industry ?? p.industry, profile.designation ?? p.designation, req.user.id,
          ]
        );
      }
    }

    res.json({ success: true, message: 'Profile updated successfully' });
  } catch (err) {
    next(err);
  }
};

// @route  PUT /api/users/:id/status  (admin only) - activate/deactivate a user
const setUserActiveStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    const result = await pool.query(
      `UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING id, name, email, role, is_active`,
      [isActive, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, user: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

module.exports = { getUsers, updateProfile, setUserActiveStatus };
