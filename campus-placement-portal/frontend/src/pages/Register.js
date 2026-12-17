import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('student');
  const [form, setForm] = useState({
    name: '', email: '', password: '', phone: '',
    rollNumber: '', branch: '', degree: '', graduationYear: '', cgpa: '',
    companyName: '', companyWebsite: '', industry: '', designation: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const profile = role === 'student'
        ? {
            rollNumber: form.rollNumber, branch: form.branch, degree: form.degree,
            graduationYear: form.graduationYear ? Number(form.graduationYear) : null,
            cgpa: form.cgpa ? Number(form.cgpa) : null,
          }
        : role === 'recruiter'
        ? {
            companyName: form.companyName, companyWebsite: form.companyWebsite,
            industry: form.industry, designation: form.designation,
          }
        : undefined;

      await register({
        name: form.name, email: form.email, password: form.password,
        phone: form.phone, role, profile,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card" style={{ maxWidth: 520 }}>
        <h2>Create an account</h2>
        <p className="text-muted mb-16">Join the Smart Campus Placement Portal</p>

        <div className="role-toggle">
          {['student', 'recruiter', 'admin'].map((r) => (
            <button key={r} type="button" className={role === r ? 'active' : ''} onClick={() => setRole(r)}>
              {r}
            </button>
          ))}
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Full Name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>

          <div className="form-group">
            <label>Email</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>

          {role === 'student' && (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label>Roll Number</label>
                  <input value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Branch</label>
                  <input value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} placeholder="Computer Science" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Degree</label>
                  <input value={form.degree} onChange={(e) => setForm({ ...form, degree: e.target.value })} placeholder="B.Tech" />
                </div>
                <div className="form-group">
                  <label>Graduation Year</label>
                  <input type="number" value={form.graduationYear} onChange={(e) => setForm({ ...form, graduationYear: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>CGPA</label>
                  <input type="number" step="0.01" value={form.cgpa} onChange={(e) => setForm({ ...form, cgpa: e.target.value })} />
                </div>
              </div>
            </>
          )}

          {role === 'recruiter' && (
            <>
              <div className="form-group">
                <label>Company Name</label>
                <input required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Industry</label>
                  <input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Designation</label>
                  <input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Company Website</label>
                <input value={form.companyWebsite} onChange={(e) => setForm({ ...form, companyWebsite: e.target.value })} />
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
