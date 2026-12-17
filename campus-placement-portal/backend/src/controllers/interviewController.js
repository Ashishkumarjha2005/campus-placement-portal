const pool = require('../config/db');

// @route  POST /api/interviews
// @access Private (recruiter/admin)
const scheduleInterview = async (req, res, next) => {
  try {
    const {
      applicationId, roundNumber, roundType, scheduledAt,
      durationMinutes, mode, locationOrLink, interviewerName,
    } = req.body;

    if (!applicationId || !scheduledAt) {
      return res.status(400).json({ success: false, message: 'applicationId and scheduledAt are required' });
    }

    const appResult = await pool.query(
      `SELECT a.*, j.recruiter_id FROM applications a JOIN jobs j ON j.id = a.job_id WHERE a.id = $1`,
      [applicationId]
    );
    if (appResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    const application = appResult.rows[0];
    if (req.user.role === 'recruiter' && application.recruiter_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const result = await pool.query(
      `INSERT INTO interviews
        (application_id, round_number, round_type, scheduled_at, duration_minutes, mode, location_or_link, interviewer_name)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        applicationId, roundNumber || 1, roundType || 'technical', scheduledAt,
        durationMinutes || 30, mode || 'online', locationOrLink || null, interviewerName || null,
      ]
    );

    // Move application into "interview" status if not already further along
    await pool.query(
      `UPDATE applications SET status = 'interview', updated_at = NOW()
       WHERE id = $1 AND status IN ('applied','shortlisted')`,
      [applicationId]
    );

    res.status(201).json({ success: true, interview: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/interviews
// @access Private
const getInterviews = async (req, res, next) => {
  try {
    const { applicationId, status, upcoming } = req.query;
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
    if (applicationId) {
      conditions.push(`i.application_id = $${idx++}`);
      values.push(applicationId);
    }
    if (status) {
      conditions.push(`i.status = $${idx++}`);
      values.push(status);
    }
    if (upcoming === 'true') {
      conditions.push(`i.scheduled_at >= NOW()`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT i.*, a.student_id, a.job_id, j.title AS job_title, rp.company_name,
              u.name AS student_name, u.email AS student_email
       FROM interviews i
       JOIN applications a ON a.id = i.application_id
       JOIN jobs j ON j.id = a.job_id
       LEFT JOIN recruiter_profiles rp ON rp.user_id = j.recruiter_id
       JOIN users u ON u.id = a.student_id
       ${whereClause}
       ORDER BY i.scheduled_at ASC`,
      values
    );

    res.json({ success: true, interviews: result.rows });
  } catch (err) {
    next(err);
  }
};

// @route  PUT /api/interviews/:id
// @access Private (recruiter/admin) - update status/feedback/result, or reschedule
const updateInterview = async (req, res, next) => {
  try {
    const interviewResult = await pool.query(
      `SELECT i.*, j.recruiter_id FROM interviews i
       JOIN applications a ON a.id = i.application_id
       JOIN jobs j ON j.id = a.job_id
       WHERE i.id = $1`,
      [req.params.id]
    );
    if (interviewResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Interview not found' });
    }
    const interview = interviewResult.rows[0];
    if (req.user.role === 'recruiter' && interview.recruiter_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const fields = {
      scheduled_at: req.body.scheduledAt ?? interview.scheduled_at,
      status: req.body.status ?? interview.status,
      feedback: req.body.feedback ?? interview.feedback,
      result: req.body.result ?? interview.result,
      interviewer_name: req.body.interviewerName ?? interview.interviewer_name,
      location_or_link: req.body.locationOrLink ?? interview.location_or_link,
    };

    const result = await pool.query(
      `UPDATE interviews SET scheduled_at=$1, status=$2, feedback=$3, result=$4,
       interviewer_name=$5, location_or_link=$6 WHERE id=$7 RETURNING *`,
      [
        fields.scheduled_at, fields.status, fields.feedback, fields.result,
        fields.interviewer_name, fields.location_or_link, req.params.id,
      ]
    );

    res.json({ success: true, interview: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

module.exports = { scheduleInterview, getInterviews, updateInterview };
