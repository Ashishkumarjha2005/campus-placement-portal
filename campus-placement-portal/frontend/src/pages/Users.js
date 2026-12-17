import React, { useEffect, useState, useCallback } from 'react';
import api from '../api/axios';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (role) params.role = role;
      if (search) params.search = search;
      const { data } = await api.get('/users', { params });
      setUsers(data.users);
    } finally {
      setLoading(false);
    }
  }, [role, search]);

  useEffect(() => { load(); }, [load]);

  const toggleActive = async (u) => {
    await api.put(`/users/${u.id}/status`, { isActive: !u.is_active });
    load();
  };

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>User Management</h1>
          <p>Manage students, recruiters, and administrators.</p>
        </div>
      </div>

      <div className="search-bar">
        <input placeholder="Search by name or email..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All Roles</option>
          <option value="student">Student</option>
          <option value="recruiter">Recruiter</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      {loading ? (
        <div className="spinner" />
      ) : (
        <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
          <table>
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Phone</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td style={{ textTransform: 'capitalize' }}>{u.role}</td>
                  <td>{u.phone || '-'}</td>
                  <td><span className={`pill ${u.is_active ? 'pill-offered' : 'pill-rejected'}`}>{u.is_active ? 'Active' : 'Disabled'}</span></td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => toggleActive(u)}>
                      {u.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Users;
