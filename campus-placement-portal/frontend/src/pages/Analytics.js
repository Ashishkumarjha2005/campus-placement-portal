import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line,
} from 'recharts';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const COLORS = ['#4f46e5', '#0ea5e9', '#f59e0b', '#16a34a', '#dc2626', '#6b7280'];

const Analytics = () => {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [byStatus, setByStatus] = useState([]);
  const [byBranch, setByBranch] = useState([]);
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const requests = [
          api.get('/analytics/overview'),
          api.get('/analytics/applications-by-status'),
          api.get('/analytics/jobs-trend'),
        ];
        if (user.role === 'admin') requests.push(api.get('/analytics/placements-by-branch'));

        const results = await Promise.all(requests);
        setOverview(results[0].data.overview);
        setByStatus(results[1].data.data);
        setTrend(results[2].data.data);
        if (user.role === 'admin') setByBranch(results[3].data.data);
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
          <h1>Placement Analytics</h1>
          <p>Insights into hiring pipeline and outcomes.</p>
        </div>
      </div>

      <div className="grid grid-4 mb-16">
        {user.role === 'admin' && (
          <>
            <Stat label="Total Students" value={overview.totalStudents} />
            <Stat label="Total Recruiters" value={overview.totalRecruiters} />
          </>
        )}
        <Stat label="Total Applications" value={overview.totalApplications} />
        <Stat label="Total Placements" value={overview.totalPlacements} />
        <Stat label="Avg Package (LPA)" value={overview.averagePackage} />
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h3>Applications by Status</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={byStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={90} label>
                {byStatus.map((entry, index) => <Cell key={entry.status} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3>Applications Trend</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="applications" stroke="#4f46e5" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {user.role === 'admin' && byBranch.length > 0 && (
          <div className="card" style={{ gridColumn: '1 / -1' }}>
            <h3>Placements by Branch</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={byBranch}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="branch" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="placed_count" name="Students Placed" fill="#4f46e5" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

const Stat = ({ label, value }) => (
  <div className="card stat-card">
    <span className="stat-label">{label}</span>
    <span className="stat-value">{value ?? '-'}</span>
  </div>
);

export default Analytics;
