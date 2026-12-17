const pool = require('../config/db');

// @route  GET /api/analytics/overview
// @access Private (admin, recruiter get scoped view)
const getOverview = async (req, res, next) => {
  try {
    const recruiterFilter = req.user.role === 'recruiter' ? `WHERE j.recruiter_id = ${Number(req.user.id)}` : '';

    const [totalStudents, totalRecruiters, totalJobs, openJobs, totalApplications, totalPlacements, avgPackage] =
      await Promise.all([
        req.user.role === 'admin'
          ? pool.query(`SELECT COUNT(*) FROM users WHERE role = 'student'`)
          : Promise.resolve({ rows: [{ count: null }] }),
        req.user.role === 'admin'
          ? pool.query(`SELECT COUNT(*) FROM users WHERE role = 'recruiter'`)
          : Promise.resolve({ rows: [{ count: null }] }),
        pool.query(`SELECT COUNT(*) FROM jobs j ${recruiterFilter}`),
        pool.query(`SELECT COUNT(*) FROM jobs j ${recruiterFilter} ${recruiterFilter ? 'AND' : 'WHERE'} status = 'open'`),
        pool.query(
          `SELECT COUNT(*) FROM applications a JOIN jobs j ON j.id = a.job_id ${recruiterFilter}`
        ),
        pool.query(
          `SELECT COUNT(*) FROM placements p JOIN jobs j ON j.id = p.job_id ${recruiterFilter}`
        ),
        pool.query(
          `SELECT AVG(package_offered) AS avg_package FROM placements p JOIN jobs j ON j.id = p.job_id ${recruiterFilter}`
        ),
      ]);

    res.json({
      success: true,
      overview: {
        totalStudents: totalStudents.rows[0].count !== null ? Number(totalStudents.rows[0].count) : undefined,
        totalRecruiters: totalRecruiters.rows[0].count !== null ? Number(totalRecruiters.rows[0].count) : undefined,
        totalJobs: Number(totalJobs.rows[0].count),
        openJobs: Number(openJobs.rows[0].count),
        totalApplications: Number(totalApplications.rows[0].count),
        totalPlacements: Number(totalPlacements.rows[0].count),
        averagePackage: avgPackage.rows[0].avg_package ? Number(avgPackage.rows[0].avg_package).toFixed(2) : 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/analytics/applications-by-status
const getApplicationsByStatus = async (req, res, next) => {
  try {
    const recruiterFilter = req.user.role === 'recruiter' ? `WHERE j.recruiter_id = $1` : '';
    const values = req.user.role === 'recruiter' ? [req.user.id] : [];

    const result = await pool.query(
      `SELECT a.status, COUNT(*) AS count
       FROM applications a JOIN jobs j ON j.id = a.job_id
       ${recruiterFilter}
       GROUP BY a.status
       ORDER BY count DESC`,
      values
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/analytics/placements-by-branch  (admin)
const getPlacementsByBranch = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT sp.branch, COUNT(*) AS placed_count, AVG(p.package_offered) AS avg_package
       FROM placements p
       JOIN student_profiles sp ON sp.user_id = p.student_id
       GROUP BY sp.branch
       ORDER BY placed_count DESC`
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/analytics/jobs-trend  (applications & placements over time)
const getMonthlyTrend = async (req, res, next) => {
  try {
    const recruiterFilter = req.user.role === 'recruiter' ? `WHERE j.recruiter_id = $1` : '';
    const values = req.user.role === 'recruiter' ? [req.user.id] : [];

    const result = await pool.query(
      `SELECT TO_CHAR(a.applied_at, 'YYYY-MM') AS month, COUNT(*) AS applications
       FROM applications a JOIN jobs j ON j.id = a.job_id
       ${recruiterFilter}
       GROUP BY month ORDER BY month ASC`,
      values
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
};

module.exports = { getOverview, getApplicationsByStatus, getPlacementsByBranch, getMonthlyTrend };
