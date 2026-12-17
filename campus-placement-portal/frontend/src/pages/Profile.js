import React, { useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Profile = () => {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    name: user.name, phone: user.phone || '',
    rollNumber: user.profile?.roll_number || '', branch: user.profile?.branch || '',
    degree: user.profile?.degree || '', graduationYear: user.profile?.graduation_year || '',
    cgpa: user.profile?.cgpa || '', skills: (user.profile?.skills || []).join(', '),
    resumeUrl: user.profile?.resume_url || '', linkedinUrl: user.profile?.linkedin_url || '',
    githubUrl: user.profile?.github_url || '', backlogCount: user.profile?.backlog_count || 0,
    companyName: user.profile?.company_name || '', companyWebsite: user.profile?.company_website || '',
    industry: user.profile?.industry || '', designation: user.profile?.designation || '',
  });
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    setLoading(true);
    try {
      const profile = user.role === 'student'
        ? {
            rollNumber: form.rollNumber, branch: form.branch, degree: form.degree,
            graduationYear: form.graduationYear ? Number(form.graduationYear) : null,
            cgpa: form.cgpa ? Number(form.cgpa) : null,
            skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
            resumeUrl: form.resumeUrl, linkedinUrl: form.linkedinUrl, githubUrl: form.githubUrl,
            backlogCount: Number(form.backlogCount) || 0,
          }
        : user.role === 'recruiter'
        ? {
            companyName: form.companyName, companyWebsite: form.companyWebsite,
            industry: form.industry, designation: form.designation,
          }
        : undefined;

      await api.put('/users/profile', { name: form.name, phone: form.phone, profile });
      setUser({ ...user, name: form.name, phone: form.phone });
      setSuccess('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container page" style={{ maxWidth: 640 }}>
      <div className="page-header"><h1>My Profile</h1></div>
      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label>Email (read-only)</label>
            <input value={user.email} disabled />
          </div>

          {user.role === 'student' && (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label>Roll Number</label>
                  <input value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Branch</label>
                  <input value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Degree</label>
                  <input value={form.degree} onChange={(e) => setForm({ ...form, degree: e.target.value })} />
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
              <div className="form-group">
                <label>Backlogs</label>
                <input type="number" min={0} value={form.backlogCount} onChange={(e) => setForm({ ...form, backlogCount: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Skills (comma separated)</label>
                <input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Resume URL</label>
                <input value={form.resumeUrl} onChange={(e) => setForm({ ...form, resumeUrl: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>LinkedIn URL</label>
                  <input value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>GitHub URL</label>
                  <input value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} />
                </div>
              </div>
            </>
          )}

          {user.role === 'recruiter' && (
            <>
              <div className="form-group">
                <label>Company Name</label>
                <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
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

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
