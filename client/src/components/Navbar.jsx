import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';
import './Navbar.css';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
  };

  return (
    <header className="navbar">
      <div className="navbar-accent" />
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand" onClick={() => setMenuOpen(false)}>
          <BrandLogo variant="navbar" />
        </Link>

        <button
          className="navbar-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          <span />
          <span />
          <span />
        </button>

        <nav className={`navbar-nav ${menuOpen ? 'open' : ''}`}>
          <NavLink to="/" end onClick={() => setMenuOpen(false)}>Home</NavLink>
          <NavLink to="/browse" onClick={() => setMenuOpen(false)}>Browse Profiles</NavLink>
          <NavLink to="/about" onClick={() => setMenuOpen(false)}>About</NavLink>
          <NavLink to="/contact" onClick={() => setMenuOpen(false)}>Contact</NavLink>

          {user ? (
            <>
              {isAdmin ? (
                <>
                  <NavLink to="/admin" onClick={() => setMenuOpen(false)}>Admin</NavLink>
                  <NavLink to="/admin/profiles" onClick={() => setMenuOpen(false)}>All Profiles</NavLink>
                  <NavLink to="/admin/create-profile" onClick={() => setMenuOpen(false)}>Create Profile</NavLink>
                </>
              ) : (
                <NavLink to="/dashboard" onClick={() => setMenuOpen(false)}>Dashboard</NavLink>
              )}
              <button className="nav-logout" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={() => setMenuOpen(false)}>Login</NavLink>
              <Link to="/signup" className="btn btn-primary btn-sm nav-cta" onClick={() => setMenuOpen(false)}>
                Create Profile
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
