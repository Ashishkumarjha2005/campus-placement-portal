import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusPill from '../components/StatusPill';

const Dashboard = () => {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [recentJobs, setRecentJobs] = useState([]);
  const [recentApplications, setRecentApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const requests = [api.get('/jobs?limit=5')];
        const hasOverview = user.role !== 'student';
        const hasApplications = user.role === 'student' || user.role === 'recruiter';

        if (hasOverview) requests.push(api.get('/analytics/overview'));
        if (hasApplications) requests.push(api.get('/applications?limit=5'));

        const results = await Promise.all(requests);
        setRecentJobs(results[0].data.
          jobs || []);

        let nextIndex = 1;
        if (hasOverview) {
          setOverview(results[nextIndex].data.overview || null);
          nextIndex += 1;
        }

        if (hasApplications) {
          setRecentApplications(results[nextIndex].data.applications || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user.role]);

  if (loading) return <div className="spinner" />;

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>Welcome, {user.name.split(' ')[0]} 👋</h1>
          <p>Here's what's happening in your placement journey today.</p>
        </div>
        {user.role === 'recruiter' && <Link to="/jobs/new" className="btn btn-primary">+ Post a Job</Link>}
      </div>

      {overview && (
        <div className="grid grid-4 mb-16">
          {user.role === 'admin' && (
            <>
              <StatCard label="Total Students" value={overview.totalStudents} />
              <StatCard label="Total Recruiters" value={overview.totalRecruiters} />
            </>
          )}
          <StatCard label="Total Jobs" value={overview.totalJobs} />
          <StatCard label="Open Jobs" value={overview.openJobs} />
          <StatCard label="Applications" value={overview.totalApplications} />
          <StatCard label="Placements" value={overview.totalPlacements} />
        </div>
      )}

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="flex-between mb-16">
            <h3 style={{ margin: 0 }}>Recent Job Postings</h3>
            <Link to="/jobs" className="btn btn-secondary btn-sm">View all</Link>
          </div>
          {recentJobs.length === 0 && <p className="text-muted">No jobs available right now.</p>}
          {recentJobs.map((job) => (
            <div key={job.id} className="flex-between" style={{ padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
              <div>
                <Link to={`/jobs/${job.id}`} style={{ fontWeight: 600 }}>{job.title}</Link>
                <p className="text-muted" style={{ margin: '2px 0 0', fontSize: '0.82rem' }}>{job.company_name || 'Company'}</p>
              </div>
              <StatusPill status={job.status} />
            </div>
          ))}
        </div>

        {(user.role === 'student' || user.role === 'recruiter') && (
          <div className="card">
            <div className="flex-between mb-16">
              <h3 style={{ margin: 0 }}>{user.role === 'student' ? 'My Recent Applications' : 'Recent Applications Received'}</h3>
              <Link to="/applications" className="btn btn-secondary btn-sm">View all</Link>
            </div>
            {recentApplications.length === 0 && <p className="text-muted">No applications yet.</p>}
            {recentApplications.map((app) => (
              <div key={app.id} className="flex-between" style={{ padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
                <div>
                  <p style={{ fontWeight: 600, margin: 0 }}>{app.job_title}</p>
                  <p className="text-muted" style={{ margin: '2px 0 0', fontSize: '0.82rem' }}>
                    {user.role === 'recruiter' ? app.student_name : app.company_name}
                  </p>
                </div>
                <StatusPill status={app.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const StatCard = ({ label, value }) => (
  <div className="card stat-card">
    <span className="stat-label">{label}</span>
    <span className="stat-value">{value ?? '-'}</span>
  </div>
);

export default Dashboard;
