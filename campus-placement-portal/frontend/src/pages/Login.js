import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role) => {
    const demo = {
      admin: { email: 'admin@campus.edu', password: 'Admin@123' },
      recruiter: { email: 'recruiter@techcorp.com', password: 'Recruiter@123' },
      student: { email: 'student@campus.edu', password: 'Student@123' },
    };
    setForm(demo[role]);
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <h2>Welcome back</h2>
        <p className="text-muted mb-16">Sign in to Smart Campus Placement Portal</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
            />
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-16">
          <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: 8 }}>Quick demo login:</p>
          <div className="flex gap-8">
            <button className="btn btn-secondary btn-sm" onClick={() => fillDemo('student')}>Student</button>
            <button className="btn btn-secondary btn-sm" onClick={() => fillDemo('recruiter')}>Recruiter</button>
            <button className="btn btn-secondary btn-sm" onClick={() => fillDemo('admin')}>Admin</button>
          </div>
        </div>

        <p className="auth-switch">
          Don't have an account? <Link to="/register">Create one</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
