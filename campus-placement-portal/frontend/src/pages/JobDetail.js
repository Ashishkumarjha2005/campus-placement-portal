import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusPill from '../components/StatusPill';

const JobDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [applied, setApplied] = useState(false);
  const [coverNote, setCoverNote] = useState('');
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get(`/jobs/${id}`);
        setJob(data.job);
        if (user.role === 'student') {
          const appRes = await api.get('/applications', { params: { jobId: id } });
          setApplied(appRes.data.applications.length > 0);
        }
      } catch (err) {
        setError('Could not load job details');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, user.role]);

  const handleApply = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/applications', { jobId: id, coverNote });
      setApplied(true);
      setShowApplyForm(false);
      setSuccess('Application submitted successfully!');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to apply');
    }
  };

  if (loading) return <div className="spinner" />;
  if (!job) return <div className="container page"><p>Job not found.</p></div>;

  return (
    <div className="container page" style={{ maxWidth: 800 }}>
      <button className="btn btn-secondary btn-sm mb-16" onClick={() => navigate(-1)}>← Back</button>

      <div className="card">
        <div className="job-card-top mb-16">
          <div>
            <h1 style={{ margin: 0 }}>{job.title}</h1>
            <p className="text-muted" style={{ marginTop: 4 }}>{job.company_name || job.recruiter_name}</p>
          </div>
          <StatusPill status={job.status} />
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <div className="job-meta mb-16">
          <span>📍 {job.location || 'Not specified'}</span>
          <span>💼 {job.job_type}</span>
          <span>🏠 {job.work_mode}</span>
          {(job.package_min || job.package_max) && <span>💰 ₹{job.package_min || 0}–₹{job.package_max || 0} LPA</span>}
          {job.application_deadline && <span>⏰ Apply by {new Date(job.application_deadline).toLocaleDateString()}</span>}
        </div>

        <h3>Job Description</h3>
        <p style={{ whiteSpace: 'pre-line' }}>{job.description}</p>

        <div className="grid grid-2 mt-16">
          <div>
            <h4>Eligibility</h4>
            <p className="text-muted" style={{ margin: 0 }}>Minimum CGPA: {job.min_cgpa || 'None'}</p>
            <p className="text-muted" style={{ margin: 0 }}>Max Backlogs: {job.max_backlogs ?? 'None'}</p>
            <p className="text-muted" style={{ margin: 0 }}>Openings: {job.openings}</p>
          </div>
          <div>
            <h4>Eligible Branches</h4>
            <div className="job-tags">
              {(job.eligible_branches || []).length
                ? job.eligible_branches.map((b) => <span key={b} className="tag">{b}</span>)
                : <span className="text-muted">All branches</span>}
            </div>
          </div>
        </div>

        <h4 className="mt-16">Skills Required</h4>
        <div className="job-tags">
          {(job.skills_required || []).map((s) => <span key={s} className="tag">{s}</span>)}
        </div>

        {user.role === 'student' && (
          <div className="mt-24">
            {applied ? (
              <div className="alert alert-success" style={{ margin: 0 }}>✓ You have already applied to this job.</div>
            ) : job.status !== 'open' ? (
              <p className="text-muted">This job is no longer accepting applications.</p>
            ) : !showApplyForm ? (
              <button className="btn btn-primary" onClick={() => setShowApplyForm(true)}>Apply Now</button>
            ) : (
              <form onSubmit={handleApply}>
                <div className="form-group">
                  <label>Cover Note (optional)</label>
                  <textarea rows={4} value={coverNote} onChange={(e) => setCoverNote(e.target.value)} placeholder="Why are you a great fit for this role?" />
                </div>
                <div className="flex gap-8">
                  <button type="submit" className="btn btn-primary">Submit Application</button>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowApplyForm(false)}>Cancel</button>
                </div>
              </form>
            )}
          </div>
        )}

        {user.role === 'recruiter' && job.recruiter_id === user.id && (
          <div className="flex gap-8 mt-24">
            <Link to={`/jobs/${job.id}/edit`} className="btn btn-secondary">Edit Job</Link>
            <Link to={`/applications?jobId=${job.id}`} className="btn btn-primary">View Applicants</Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default JobDetail;
