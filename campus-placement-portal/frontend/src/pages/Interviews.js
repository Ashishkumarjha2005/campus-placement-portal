import React, { useEffect, useState, useCallback } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusPill from '../components/StatusPill';

const Interviews = () => {
  const { user } = useAuth();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/interviews');
      setInterviews(data.interviews);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const saveFeedback = async (id, payload) => {
    await api.put(`/interviews/${id}`, payload);
    setEditing(null);
    load();
  };

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>Interviews</h1>
          <p>{user.role === 'student' ? 'Your upcoming and past interviews.' : 'Scheduled interview rounds.'}</p>
        </div>
      </div>

      {loading ? (
        <div className="spinner" />
      ) : interviews.length === 0 ? (
        <div className="empty-state">No interviews scheduled yet.</div>
      ) : (
        <div className="grid grid-2">
          {interviews.map((iv) => (
            <div key={iv.id} className="card">
              <div className="flex-between">
                <div>
                  <p style={{ fontWeight: 700, margin: 0 }}>{iv.job_title}</p>
                  <p className="text-muted" style={{ margin: '2px 0 0', fontSize: '0.85rem' }}>
                    {user.role === 'student' ? iv.company_name : iv.student_name}
                  </p>
                </div>
                <StatusPill status={iv.status} />
              </div>
              <div className="job-meta mt-16">
                <span>🗓 {new Date(iv.scheduled_at).toLocaleString()}</span>
                <span>⏱ {iv.duration_minutes} min</span>
                <span>🎯 Round {iv.round_number} · {iv.round_type}</span>
              </div>
              <p className="text-muted" style={{ fontSize: '0.85rem', marginTop: 8 }}>
                {iv.mode === 'online' ? '💻 Online' : '📍 Offline'}: {iv.location_or_link || 'TBD'}
              </p>
              {iv.interviewer_name && <p className="text-muted" style={{ fontSize: '0.85rem' }}>Interviewer: {iv.interviewer_name}</p>}
              {iv.feedback && (
                <div className="mt-16" style={{ background: '#f8f9fd', padding: 10, borderRadius: 8 }}>
                  <p style={{ margin: 0, fontSize: '0.85rem' }}><strong>Feedback:</strong> {iv.feedback}</p>
                  <p style={{ margin: '4px 0 0', fontSize: '0.85rem' }}><strong>Result:</strong> {iv.result}</p>
                </div>
              )}

              {(user.role === 'recruiter' || user.role === 'admin') && (
                editing === iv.id ? (
                  <InlineFeedbackForm interview={iv} onCancel={() => setEditing(null)} onSave={(payload) => saveFeedback(iv.id, payload)} />
                ) : (
                  <button className="btn btn-secondary btn-sm mt-16" onClick={() => setEditing(iv.id)}>Update Status / Feedback</button>
                )
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const InlineFeedbackForm = ({ interview, onCancel, onSave }) => {
  const [status, setStatus] = useState(interview.status);
  const [result, setResult] = useState(interview.result || 'pending');
  const [feedback, setFeedback] = useState(interview.feedback || '');

  return (
    <div className="mt-16">
      <div className="form-group">
        <label>Status</label>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="scheduled">Scheduled</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="rescheduled">Rescheduled</option>
        </select>
      </div>
      <div className="form-group">
        <label>Result</label>
        <select value={result} onChange={(e) => setResult(e.target.value)}>
          <option value="pending">Pending</option>
          <option value="pass">Pass</option>
          <option value="fail">Fail</option>
        </select>
      </div>
      <div className="form-group">
        <label>Feedback</label>
        <textarea rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
      </div>
      <div className="flex gap-8">
        <button className="btn btn-primary btn-sm" onClick={() => onSave({ status, result, feedback })}>Save</button>
        <button className="btn btn-secondary btn-sm" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
};

export default Interviews;
