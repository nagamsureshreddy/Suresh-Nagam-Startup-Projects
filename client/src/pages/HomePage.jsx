import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import axios from 'axios';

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
  const navigate = useNavigate();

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
          <button type="button" className="secondary-btn" onClick={() => navigate('/')}>
            Home
          </button>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => navigate('/register-restaurant')}
          >
            Enroll Your Restaurant
          </button>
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
          <p>Enter restaurant name to see matching results and open the menu page.</p>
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
          <p>
            Register your restaurant in QRunch and start sharing your menu through QR/barcodes.
          </p>
          <div className="owner-actions">
            <button
              type="button"
              className="secondary-btn"
              onClick={() => navigate('/register-restaurant')}
            >
              Enroll Your Restaurant
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

export default HomePage;

