import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';

function toUrlName(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function HomePage() {
  const [restaurantName, setRestaurantName] = useState('');
  const [matches, setMatches] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const navigate = useNavigate();
  const { profile, loading: authLoading, isAuthenticated, logout } = useAuth();
  const isOwner = isAuthenticated && profile?.role === 'owner';
  const isCustomer = isAuthenticated && profile?.role === 'customer';

  const goToEnroll = () => {
    if (isOwner) navigate('/register-restaurant');
    else navigate('/signin', { state: { from: 'register' } });
  };

  useEffect(() => {
    function handleClickOutside(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const query = restaurantName.trim();
    if (!query) {
      setMatches([]);
      return undefined;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const res = await axios.get('/api/menu/restaurants/search', { params: { q: query } });
        setMatches(res.data.restaurants || []);
      } catch (err) {
        setMatches([]);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [restaurantName]);

  const selectRestaurant = (restaurant) => {
    const urlName = toUrlName(restaurant.name) || 'restaurant';
    navigate(`/menu/${encodeURIComponent(urlName)}?id=${encodeURIComponent(restaurant._id)}`);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!matches.length) return;
    selectRestaurant(matches[0]);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <nav className="top-nav">
          <div className="top-nav-left">
            <button type="button" className="secondary-btn" onClick={() => navigate('/')}>
              Home
            </button>
            {!isCustomer && (
              <button type="button" className="secondary-btn" onClick={goToEnroll}>
                {isOwner ? 'Enroll Your Restaurant' : 'Sign in to enroll'}
              </button>
            )}
          </div>
          <div className="profile-wrap" ref={profileRef}>
            <button
              type="button"
              className="profile-trigger"
              aria-label="Account menu"
              aria-expanded={profileOpen}
              onClick={() => setProfileOpen((o) => !o)}
            >
              <span className="profile-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                </svg>
              </span>
            </button>
            {profileOpen && (
              <div className="profile-dropdown" role="menu">
                {authLoading ? (
                  <div className="profile-dropdown-row muted">Loading…</div>
                ) : isAuthenticated ? (
                  <>
                    <div className="profile-dropdown-row profile-email" title={profile.email}>
                      {profile.ownerName || profile.username || profile.email}
                    </div>
                    {(profile.username || profile.email) && (
                      <div className="profile-dropdown-row muted" style={{ fontSize: '0.8rem' }}>
                        {profile.username && `@${profile.username}`}
                        {profile.username && profile.email ? ' · ' : ''}
                        {profile.email}
                      </div>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      className="profile-dropdown-btn"
                      onClick={() => {
                        navigate('/profile');
                        setProfileOpen(false);
                      }}
                    >
                      My profile
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="profile-dropdown-btn"
                      onClick={() => {
                        logout();
                        setProfileOpen(false);
                      }}
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      className="profile-dropdown-btn"
                      onClick={() => {
                        navigate('/signin');
                        setProfileOpen(false);
                      }}
                    >
                      Sign in
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="profile-dropdown-btn"
                      onClick={() => {
                        navigate('/signup');
                        setProfileOpen(false);
                      }}
                    >
                      Sign up
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </nav>
        <div className="brand-wrap">
          <div className="logo-mark" aria-hidden="true">
            QR
          </div>
          <div>
            <h1>QRunch</h1>
            <p>Scan, browse menus, review food, and share survey feedback.</p>
          </div>
        </div>
      </header>

      <main className="app-main">
        <section className="card">
          <h2>Find your restaurant</h2>
          <p>
            Search for a restaurant, open its menu, and place an order.{' '}
            {isCustomer ? (
              <>You are signed in as a customer — use <strong>Create order</strong> on the menu page.</>
            ) : (
              <>
                <Link to="/signup">Create a customer account</Link> or{' '}
                <Link to="/signin">sign in</Link> as a customer to order.
              </>
            )}
          </p>
          <form onSubmit={handleSubmit} className="form-inline">
            <input
              type="text"
              placeholder="Type restaurant name..."
              value={restaurantName}
              onChange={(e) => setRestaurantName(e.target.value)}
            />
            <button type="submit">Open Restaurant</button>
          </form>
          {isSearching && <p className="muted">Searching...</p>}
          {!isSearching && matches.length > 0 && (
            <div className="search-dropdown">
              {matches.map((restaurant) => (
                <button
                  key={restaurant._id}
                  type="button"
                  className="search-option"
                  onClick={() => selectRestaurant(restaurant)}
                >
                  <span>{restaurant.name}</span>
                  {restaurant.location && <span className="muted">{restaurant.location}</span>}
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="card secondary">
          <h2>For restaurant owners</h2>
          {isCustomer ? (
            <p className="muted">
              Registering a restaurant is limited to <strong>owner</strong> accounts. Your account is a
              customer. Sign out and create an account with role &quot;Owner&quot; if you manage a
              restaurant.
            </p>
          ) : (
            <>
              <p>
                Register your restaurant in QRunch and start sharing your menu through QR/barcodes.
                You must be signed in as an <strong>owner</strong>.
              </p>
              <div className="owner-actions">
                <button type="button" className="secondary-btn" onClick={goToEnroll}>
                  {isOwner ? 'Enroll Your Restaurant' : 'Sign in to enroll'}
                </button>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default HomePage;

