import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusPill from '../components/StatusPill';

const JobList = () => {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', jobType: '', workMode: '' });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 9, ...filters };
      Object.keys(params).forEach((k) => !params[k] && delete params[k]);
      const { data } = await api.get('/jobs', { params });
      setJobs(data.jobs);
      setTotalPages(data.pagination.totalPages || 1);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => { loadJobs(); }, [loadJobs]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this job posting?')) return;
    await api.delete(`/jobs/${id}`);
    loadJobs();
  };

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>Job Postings</h1>
          <p>Browse and manage job & internship opportunities.</p>
        </div>
        {user.role === 'recruiter' && <Link to="/jobs/new" className="btn btn-primary">+ Post a Job</Link>}
      </div>

      <div className="search-bar">
        <input
          placeholder="Search by title or keyword..."
          value={filters.search}
          onChange={(e) => { setPage(1); setFilters({ ...filters, search: e.target.value }); }}
        />
        <select value={filters.jobType} onChange={(e) => { setPage(1); setFilters({ ...filters, jobType: e.target.value }); }}>
          <option value="">All Types</option>
          <option value="full-time">Full-time</option>
          <option value="internship">Internship</option>
          <option value="ppo">PPO</option>
          <option value="contract">Contract</option>
        </select>
        <select value={filters.workMode} onChange={(e) => { setPage(1); setFilters({ ...filters, workMode: e.target.value }); }}>
          <option value="">All Modes</option>
          <option value="onsite">Onsite</option>
          <option value="remote">Remote</option>
          <option value="hybrid">Hybrid</option>
        </select>
      </div>

      {loading ? (
        <div className="spinner" />
      ) : jobs.length === 0 ? (
        <div className="empty-state">No jobs found matching your criteria.</div>
      ) : (
        <div className="grid grid-3">
          {jobs.map((job) => (
            <div key={job.id} className="card job-card">
              <div className="job-card-top">
                <div>
                  <p className="job-title">{job.title}</p>
                  <p className="job-company">{job.company_name || job.recruiter_name}</p>
                </div>
                <StatusPill status={job.status} />
              </div>
              <div className="job-meta">
                <span>📍 {job.location || 'Not specified'}</span>
                <span>💼 {job.job_type}</span>
                <span>🏠 {job.work_mode}</span>
              </div>
              {(job.package_min || job.package_max) && (
                <p className="text-muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                  💰 ₹{job.package_min || 0} - ₹{job.package_max || 0} LPA
                </p>
              )}
              <div className="job-tags">
                {(job.skills_required || []).slice(0, 4).map((s) => <span key={s} className="tag">{s}</span>)}
              </div>
              <div className="flex gap-8 mt-16">
                <Link to={`/jobs/${job.id}`} className="btn btn-secondary btn-sm">View Details</Link>
                {user.role === 'recruiter' && job.recruiter_id === user.id && (
                  <>
                    <Link to={`/jobs/${job.id}/edit`} className="btn btn-secondary btn-sm">Edit</Link>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(job.id)}>Delete</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex gap-8 mt-24" style={{ justifyContent: 'center' }}>
          <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span className="text-muted" style={{ alignSelf: 'center' }}>Page {page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}
    </div>
  );
};

export default JobList;
