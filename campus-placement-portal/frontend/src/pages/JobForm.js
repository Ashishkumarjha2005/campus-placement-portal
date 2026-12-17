import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';

const emptyForm = {
  title: '', description: '', jobType: 'full-time', location: '', workMode: 'onsite',
  packageMin: '', packageMax: '', minCgpa: '', eligibleBranches: '', skillsRequired: '',
  maxBacklogs: 0, openings: 1, applicationDeadline: '', status: 'open',
};

const JobForm = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) {
      api.get(`/jobs/${id}`).then(({ data }) => {
        const job = data.job;
        setForm({
          title: job.title, description: job.description, jobType: job.job_type,
          location: job.location || '', workMode: job.work_mode,
          packageMin: job.package_min || '', packageMax: job.package_max || '',
          minCgpa: job.min_cgpa || '', eligibleBranches: (job.eligible_branches || []).join(', '),
          skillsRequired: (job.skills_required || []).join(', '), maxBacklogs: job.max_backlogs || 0,
          openings: job.openings || 1,
          applicationDeadline: job.application_deadline ? job.application_deadline.split('T')[0] : '',
          status: job.status,
        });
      });
    }
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        ...form,
        packageMin: form.packageMin ? Number(form.packageMin) : null,
        packageMax: form.packageMax ? Number(form.packageMax) : null,
        minCgpa: form.minCgpa ? Number(form.minCgpa) : 0,
        maxBacklogs: Number(form.maxBacklogs) || 0,
        openings: Number(form.openings) || 1,
        eligibleBranches: form.eligibleBranches.split(',').map((s) => s.trim()).filter(Boolean),
        skillsRequired: form.skillsRequired.split(',').map((s) => s.trim()).filter(Boolean),
        applicationDeadline: form.applicationDeadline || null,
      };
      if (isEdit) {
        await api.put(`/jobs/${id}`, payload);
      } else {
        await api.post('/jobs', payload);
      }
      navigate('/jobs');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save job');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container page" style={{ maxWidth: 720 }}>
      <div className="page-header">
        <h1>{isEdit ? 'Edit Job Posting' : 'Post a New Job'}</h1>
      </div>
      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Job Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Software Development Engineer" />
          </div>
          <div className="form-group">
            <label>Description *</label>
            <textarea required rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Role responsibilities, requirements, etc." />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Job Type</label>
              <select value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value })}>
                <option value="full-time">Full-time</option>
                <option value="internship">Internship</option>
                <option value="ppo">PPO</option>
                <option value="contract">Contract</option>
              </select>
            </div>
            <div className="form-group">
              <label>Work Mode</label>
              <select value={form.workMode} onChange={(e) => setForm({ ...form, workMode: e.target.value })}>
                <option value="onsite">Onsite</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div className="form-group">
              <label>Location</label>
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Pune, India" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Min Package (LPA)</label>
              <input type="number" step="0.1" value={form.packageMin} onChange={(e) => setForm({ ...form, packageMin: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Max Package (LPA)</label>
              <input type="number" step="0.1" value={form.packageMax} onChange={(e) => setForm({ ...form, packageMax: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Openings</label>
              <input type="number" min={1} value={form.openings} onChange={(e) => setForm({ ...form, openings: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Minimum CGPA</label>
              <input type="number" step="0.1" value={form.minCgpa} onChange={(e) => setForm({ ...form, minCgpa: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Max Backlogs Allowed</label>
              <input type="number" min={0} value={form.maxBacklogs} onChange={(e) => setForm({ ...form, maxBacklogs: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Application Deadline</label>
              <input type="date" value={form.applicationDeadline} onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label>Eligible Branches (comma separated)</label>
            <input value={form.eligibleBranches} onChange={(e) => setForm({ ...form, eligibleBranches: e.target.value })} placeholder="Computer Science, Information Technology" />
          </div>
          <div className="form-group">
            <label>Skills Required (comma separated)</label>
            <input value={form.skillsRequired} onChange={(e) => setForm({ ...form, skillsRequired: e.target.value })} placeholder="JavaScript, React, SQL" />
          </div>
          <div className="form-group">
            <label>Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
              <option value="draft">Draft</option>
            </select>
          </div>
          <div className="flex gap-8">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : isEdit ? 'Update Job' : 'Publish Job'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/jobs')}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default JobForm;
