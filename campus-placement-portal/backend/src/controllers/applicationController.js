const pool = require('../config/db');

// @route  POST /api/applications
// @access Private (student)
const applyToJob = async (req, res, next) => {
  try {
    const { jobId, coverNote, resumeUrl } = req.body;
    if (!jobId) {
      return res.status(400).json({ success: false, message: 'jobId is required' });
    }

    const jobResult = await pool.query('SELECT * FROM jobs WHERE id = $1', [jobId]);
    if (jobResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }
    const job = jobResult.rows[0];
    if (job.status !== 'open') {
      return res.status(400).json({ success: false, message: 'This job is not currently accepting applications' });
    }

    // Eligibility check
    const profileResult = await pool.query('SELECT * FROM student_profiles WHERE user_id = $1', [req.user.id]);
    const profile = profileResult.rows[0];
    if (profile) {
      if (job.min_cgpa && profile.cgpa && Number(profile.cgpa) < Number(job.min_cgpa)) {
        return res.status(400).json({ success: false, message: `Minimum CGPA required is ${job.min_cgpa}` });
      }
      if (job.max_backlogs !== null && profile.backlog_count > job.max_backlogs) {
        return res.status(400).json({ success: false, message: 'You do not meet the backlog eligibility criteria' });
      }
      if (job.eligible_branches?.length && profile.branch && !job.eligible_branches.includes(profile.branch)) {
        return res.status(400).json({ success: false, message: 'Your branch is not eligible for this job' });
      }
    }

    const result = await pool.query(
      `INSERT INTO applications (job_id, student_id, cover_note, resume_url)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [jobId, req.user.id, coverNote || null, resumeUrl || profile?.resume_url || null]
    );

    res.status(201).json({ success: true, application: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ success: false, message: 'You have already applied to this job' });
    }
    next(err);
  }
};

// @route  GET /api/applications
// @access Private - students see own; recruiters see applications to their jobs; admin sees all
const getApplications = async (req, res, next) => {
  try {
    const { jobId, status, page = 1, limit = 10 } = req.query;
    const conditions = [];
    const values = [];
    let idx = 1;

    if (req.user.role === 'student') {
      conditions.push(`a.student_id = $${idx++}`);
      values.push(req.user.id);
    } else if (req.user.role === 'recruiter') {
      conditions.push(`j.recruiter_id = $${idx++}`);
      values.push(req.user.id);
    }

    if (jobId) {
      conditions.push(`a.job_id = $${idx++}`);
      values.push(jobId);
    }
    if (status) {
      conditions.push(`a.status = $${idx++}`);
      values.push(status);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (Number(page) - 1) * Number(limit);

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM applications a JOIN jobs j ON j.id = a.job_id ${whereClause}`,
      values
    );
    const total = parseInt(countResult.rows[0].count, 10);

    values.push(limit, offset);
    const result = await pool.query(
      `SELECT a.*, j.title AS job_title, j.job_type, rp.company_name,
              u.name AS student_name, u.email AS student_email, sp.branch, sp.cgpa, sp.roll_number
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       LEFT JOIN recruiter_profiles rp ON rp.user_id = j.recruiter_id
       JOIN users u ON u.id = a.student_id
       LEFT JOIN student_profiles sp ON sp.user_id = a.student_id
       ${whereClause}
       ORDER BY a.applied_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      values
    );

    res.json({
      success: true,
      applications: result.rows,
      pagination: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @route  PUT /api/applications/:id/status
// @access Private (recruiter/admin)
const updateApplicationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['applied', 'shortlisted', 'interview', 'offered', 'rejected', 'withdrawn'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const appResult = await pool.query(
      `SELECT a.*, j.recruiter_id, j.id as job_id_ref FROM applications a
       JOIN jobs j ON j.id = a.job_id WHERE a.id = $1`,
      [req.params.id]
    );
    if (appResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    const application = appResult.rows[0];
    if (req.user.role === 'recruiter' && application.recruiter_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this application' });
    }

    const result = await pool.query(
      `UPDATE applications SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [status, req.params.id]
    );

    // If offered, create a placement record automatically
    if (status === 'offered') {
      const jobResult = await pool.query('SELECT * FROM jobs WHERE id = $1', [application.job_id]);
      const job = jobResult.rows[0];
      await pool.query(
        `INSERT INTO placements (student_id, job_id, application_id, package_offered)
         VALUES ($1,$2,$3,$4)
         ON CONFLICT DO NOTHING`,
        [application.student_id, application.job_id, application.id, job.package_max || job.package_min || 0]
      );
    }

    res.json({ success: true, application: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// @route  DELETE /api/applications/:id  (student withdraws)
const withdrawApplication = async (req, res, next) => {
  try {
    const appResult = await pool.query('SELECT * FROM applications WHERE id = $1', [req.params.id]);
    if (appResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    if (req.user.role === 'student' && appResult.rows[0].student_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await pool.query(`UPDATE applications SET status = 'withdrawn', updated_at = NOW() WHERE id = $1`, [req.params.id]);
    res.json({ success: true, message: 'Application withdrawn' });
  } catch (err) {
    next(err);
  }
};

module.exports = { applyToJob, getApplications, updateApplicationStatus, withdrawApplication };
