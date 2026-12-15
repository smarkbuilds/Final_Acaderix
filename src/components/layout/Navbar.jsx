import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, GraduationCap, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getTimeGreeting } from '../../utils/timeGreeting';

export function Navbar() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const { greeting } = getTimeGreeting(currentUser?.fullName || 'Student');

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="app-navbar">
      <div className="navbar-container">
        {/* Brand */}
        <div className="navbar-brand-group">
          <Link to="/student" className="navbar-logo">
            <div className="logo-icon-box">
              <GraduationCap size={20} aria-hidden="true" />
            </div>
            <span className="brand-title">Acaderix</span>
          </Link>

          {currentUser && (
            <span className="greeting-text-simple">{greeting}</span>
          )}
        </div>

        {/* Right Actions */}
        <div className="navbar-actions">
          <div className="user-profile-badge">
            <User size={15} aria-hidden="true" />
            <span className="user-name-text">
              {currentUser?.fullName} ({currentUser?.rollNumber})
            </span>
          </div>

          <button
            type="button"
            className="btn-logout"
            onClick={handleLogout}
            title="Log out and switch student"
          >
            <LogOut size={15} aria-hidden="true" />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
