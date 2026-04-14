import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/dashboard" className="navbar-brand">
          <span className="brand-icon">🎓</span> FatecWeek
        </Link>

        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}>
          ☰
        </button>

        <div className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          <Link to="/dashboard" onClick={() => setMenuOpen(false)}>Dashboard</Link>
          <Link to="/palestras" onClick={() => setMenuOpen(false)}>Palestras</Link>
          <Link to="/presenca" onClick={() => setMenuOpen(false)}>Presença</Link>
          <Link to="/votacao" onClick={() => setMenuOpen(false)}>Votação</Link>

          {isAdmin && (
            <>
              <span className="nav-divider">|</span>
              <Link to="/admin" onClick={() => setMenuOpen(false)}>Admin</Link>
            </>
          )}

          <div className="navbar-user">
            <span className="user-name">{user.name?.split(' ')[0]}</span>
            <button className="btn-sm btn-outline" onClick={handleLogout}>Sair</button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
