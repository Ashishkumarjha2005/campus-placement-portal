const pool = require('../config/db');

// @route  POST /api/jobs
// @access Private (recruiter)
const createJob = async (req, res, next) => {
  try {
    const {
      title, description, jobType, location, workMode,
      packageMin, packageMax, minCgpa, eligibleBranches,
      skillsRequired, maxBacklogs, openings, applicationDeadline, status,
    } = req.body;

    if (!title || !description || !jobType) {
      return res.status(400).json({ success: false, message: 'Title, description and job type are required' });
    }

    const result = await pool.query(
      `INSERT INTO jobs
        (recruiter_id, title, description, job_type, location, work_mode, package_min, package_max,
         min_cgpa, eligible_branches, skills_required, max_backlogs, openings, application_deadline, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *`,
      [
        req.user.id, title, description, jobType, location || null, workMode || 'onsite',
        packageMin || null, packageMax || null, minCgpa || 0,
        eligibleBranches || [], skillsRequired || [], maxBacklogs ?? 0,
        openings || 1, applicationDeadline || null, status || 'open',
      ]
    );

    res.status(201).json({ success: true, job: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/jobs
// @access Private - supports search & filters via query params
const getJobs = async (req, res, next) => {
  try {
    const { search, jobType, location, workMode, minPackage, status, branch, page = 1, limit = 10 } = req.query;

    const conditions = [];
    const values = [];
    let idx = 1;

    // Students only see open jobs by default; recruiters see their own; admin sees all
    if (req.user.role === 'recruiter') {
      conditions.push(`recruiter_id = $${idx++}`);
      values.push(req.user.id);
    } else if (req.user.role === 'student') {
      conditions.push(`status = 'open'`);
    }

    if (status && req.user.role !== 'student') {
      conditions.push(`status = $${idx++}`);
      values.push(status);
    }
    if (search) {
      conditions.push(`(title ILIKE $${idx} OR description ILIKE $${idx})`);
      values.push(`%${search}%`);
      idx++;
    }
    if (jobType) {
      conditions.push(`job_type = $${idx++}`);
      values.push(jobType);
    }
    if (location) {
      conditions.push(`location ILIKE $${idx++}`);
      values.push(`%${location}%`);
    }
    if (workMode) {
      conditions.push(`work_mode = $${idx++}`);
      values.push(workMode);
    }
    if (minPackage) {
      conditions.push(`package_max >= $${idx++}`);
      values.push(minPackage);
    }
    if (branch) {
      conditions.push(`$${idx++} = ANY(eligible_branches)`);
      values.push(branch);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (Number(page) - 1) * Number(limit);

    const countResult = await pool.query(`SELECT COUNT(*) FROM jobs ${whereClause}`, values);
    const total = parseInt(countResult.rows[0].count, 10);

    values.push(limit, offset);
    const result = await pool.query(
      `SELECT jobs.*, u.name AS recruiter_name, rp.company_name
       FROM jobs
       JOIN users u ON u.id = jobs.recruiter_id
       LEFT JOIN recruiter_profiles rp ON rp.user_id = jobs.recruiter_id
       ${whereClause}
       ORDER BY jobs.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      values
    );

    res.json({
      success: true,
      jobs: result.rows,
      pagination: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/jobs/:id
const getJobById = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT jobs.*, u.name AS recruiter_name, rp.company_name, rp.company_website
       FROM jobs
       JOIN users u ON u.id = jobs.recruiter_id
       LEFT JOIN recruiter_profiles rp ON rp.user_id = jobs.recruiter_id
       WHERE jobs.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }
    res.json({ success: true, job: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// @route  PUT /api/jobs/:id
// @access Private (recruiter who owns it, or admin)
const updateJob = async (req, res, next) => {
  try {
    const jobResult = await pool.query('SELECT * FROM jobs WHERE id = $1', [req.params.id]);
    if (jobResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }
    const job = jobResult.rows[0];
    if (req.user.role === 'recruiter' && job.recruiter_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only edit your own job postings' });
    }

    const fields = {
      title: req.body.title ?? job.title,
      description: req.body.description ?? job.description,
      job_type: req.body.jobType ?? job.job_type,
      location: req.body.location ?? job.location,
      work_mode: req.body.workMode ?? job.work_mode,
      package_min: req.body.packageMin ?? job.package_min,
      package_max: req.body.packageMax ?? job.package_max,
      min_cgpa: req.body.minCgpa ?? job.min_cgpa,
      eligible_branches: req.body.eligibleBranches ?? job.eligible_branches,
      skills_required: req.body.skillsRequired ?? job.skills_required,
      max_backlogs: req.body.maxBacklogs ?? job.max_backlogs,
      openings: req.body.openings ?? job.openings,
      application_deadline: req.body.applicationDeadline ?? job.application_deadline,
      status: req.body.status ?? job.status,
    };

    const result = await pool.query(
      `UPDATE jobs SET title=$1, description=$2, job_type=$3, location=$4, work_mode=$5,
       package_min=$6, package_max=$7, min_cgpa=$8, eligible_branches=$9, skills_required=$10,
       max_backlogs=$11, openings=$12, application_deadline=$13, status=$14, updated_at=NOW()
       WHERE id=$15 RETURNING *`,
      [
        fields.title, fields.description, fields.job_type, fields.location, fields.work_mode,
        fields.package_min, fields.package_max, fields.min_cgpa, fields.eligible_branches,
        fields.skills_required, fields.max_backlogs, fields.openings, fields.application_deadline,
        fields.status, req.params.id,
      ]
    );

    res.json({ success: true, job: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// @route  DELETE /api/jobs/:id
const deleteJob = async (req, res, next) => {
  try {
    const jobResult = await pool.query('SELECT * FROM jobs WHERE id = $1', [req.params.id]);
    if (jobResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }
    const job = jobResult.rows[0];
    if (req.user.role === 'recruiter' && job.recruiter_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only delete your own job postings' });
    }
    await pool.query('DELETE FROM jobs WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Job deleted successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = { createJob, getJobs, getJobById, updateJob, deleteJob };
