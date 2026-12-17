import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusPill from '../components/StatusPill';

const STATUS_FLOW = ['applied', 'shortlisted', 'interview', 'offered', 'rejected'];

const Applications = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const jobIdFilter = searchParams.get('jobId') || '';
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [scheduleFor, setScheduleFor] = useState(null);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (jobIdFilter) params.jobId = jobIdFilter;
      const { data } = await api.get('/applications', { params });
      setApplications(data.applications);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, jobIdFilter]);

  useEffect(() => { loadApplications(); }, [loadApplications]);

  const updateStatus = async (id, status) => {
    await api.put(`/applications/${id}/status`, { status });
    loadApplications();
  };

  const withdraw = async (id) => {
    if (!window.confirm('Withdraw this application?')) return;
    await api.delete(`/applications/${id}`);
    loadApplications();
  };

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>{user.role === 'student' ? 'My Applications' : 'Applications Received'}</h1>
          <p>Track application status across the hiring pipeline.</p>
        </div>
      </div>

      <div className="search-bar">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="applied">Applied</option>
          <option value="shortlisted">Shortlisted</option>
          <option value="interview">Interview</option>
          <option value="offered">Offered</option>
          <option value="rejected">Rejected</option>
          <option value="withdrawn">Withdrawn</option>
        </select>
      </div>

      {loading ? (
        <div className="spinner" />
      ) : applications.length === 0 ? (
        <div className="empty-state">No applications found.</div>
      ) : (
        <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Job</th>
                {user.role !== 'student' && <th>Candidate</th>}
                {user.role === 'student' && <th>Company</th>}
                <th>Applied On</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app.id}>
                  <td>{app.job_title}</td>
                  {user.role !== 'student' && (
                    <td>
                      {app.student_name}
                      <div className="text-muted" style={{ fontSize: '0.78rem' }}>{app.branch} · CGPA {app.cgpa || '-'}</div>
                    </td>
                  )}
                  {user.role === 'student' && <td>{app.company_name}</td>}
                  <td>{new Date(app.applied_at).toLocaleDateString()}</td>
                  <td><StatusPill status={app.status} /></td>
                  <td>
                    <div className="flex gap-8">
                      {(user.role === 'recruiter' || user.role === 'admin') && (
                        <>
                          <select
                            value={app.status}
                            onChange={(e) => updateStatus(app.id, e.target.value)}
                            style={{ padding: '5px 8px', fontSize: '0.78rem' }}
                          >
                            {STATUS_FLOW.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                          <button className="btn btn-secondary btn-sm" onClick={() => setScheduleFor(app)}>Schedule Interview</button>
                        </>
                      )}
                      {user.role === 'student' && app.status !== 'withdrawn' && app.status !== 'offered' && (
                        <button className="btn btn-danger btn-sm" onClick={() => withdraw(app.id)}>Withdraw</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {scheduleFor && (
        <ScheduleInterviewModal
          application={scheduleFor}
          onClose={() => setScheduleFor(null)}
          onScheduled={() => { setScheduleFor(null); loadApplications(); }}
        />
      )}
    </div>
  );
};

const ScheduleInterviewModal = ({ application, onClose, onScheduled }) => {
  const [form, setForm] = useState({
    roundNumber: 1, roundType: 'technical', scheduledAt: '', durationMinutes: 30,
    mode: 'online', locationOrLink: '', interviewerName: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/interviews', { applicationId: application.id, ...form });
      onScheduled();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to schedule interview');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <h3>Schedule Interview — {application.student_name}</h3>
        <p className="text-muted" style={{ marginTop: -8 }}>{application.job_title}</p>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="form-row">
            <div className="form-group">
              <label>Round Number</label>
              <input type="number" min={1} value={form.roundNumber} onChange={(e) => setForm({ ...form, roundNumber: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Round Type</label>
              <select value={form.roundType} onChange={(e) => setForm({ ...form, roundType: e.target.value })}>
                <option value="technical">Technical</option>
                <option value="hr">HR</option>
                <option value="managerial">Managerial</option>
                <option value="group-discussion">Group Discussion</option>
                <option value="aptitude">Aptitude</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Date & Time</label>
            <input type="datetime-local" required value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Duration (minutes)</label>
              <input type="number" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Mode</label>
              <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
                <option value="online">Online</option>
                <option value="offline">Offline</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>{form.mode === 'online' ? 'Meeting Link' : 'Location'}</label>
            <input value={form.locationOrLink} onChange={(e) => setForm({ ...form, locationOrLink: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Interviewer Name</label>
            <input value={form.interviewerName} onChange={(e) => setForm({ ...form, interviewerName: e.target.value })} />
          </div>
          <div className="flex gap-8">
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Scheduling...' : 'Schedule'}</button>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Applications;
