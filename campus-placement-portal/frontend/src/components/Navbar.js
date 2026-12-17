import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/dashboard" className="brand">🎓 Campus Placement Portal</Link>
        <div className="nav-links">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/jobs">Jobs</NavLink>
          {user.role === 'student' && <NavLink to="/applications">My Applications</NavLink>}
          {(user.role === 'recruiter' || user.role === 'admin') && (
            <NavLink to="/applications">Applications</NavLink>
          )}
          <NavLink to="/interviews">Interviews</NavLink>
          {(user.role === 'admin' || user.role === 'recruiter') && <NavLink to="/analytics">Analytics</NavLink>}
          {user.role === 'admin' && <NavLink to="/users">Users</NavLink>}
          <NavLink to="/profile">Profile</NavLink>
          <span className="badge-role">{user.role}</span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
