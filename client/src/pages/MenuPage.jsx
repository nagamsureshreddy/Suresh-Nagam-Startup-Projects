import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import axios from 'axios';

function MenuPage() {
  const { restaurantId: routeName } = useParams();
  const [searchParams] = useSearchParams();
  const restaurantLookup = searchParams.get('id') || routeName;
  const [loading, setLoading] = useState(true);
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError('');
        const [menuRes] = await Promise.all([
          axios.get(`/api/menu/restaurant/${encodeURIComponent(restaurantLookup)}`)
        ]);
        setRestaurant(menuRes.data.restaurant);
        setMenuItems(menuRes.data.items || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load menu.');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [restaurantLookup]);

  if (loading) {
    return (
      <div className="app-shell">
        <main className="app-main">
          <div className="card">
            <p>Loading menu…</p>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-shell">
        <main className="app-main">
          <div className="card error">
            <h2>Something went wrong</h2>
            <p>{error}</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>{restaurant?.name || 'Restaurant Menu'}</h1>
        {restaurant?.description && <p>{restaurant.description}</p>}
      </header>

      <main className="app-main">
        <section className="card">
          <h2>Menu</h2>
          {menuItems.length === 0 && <p>No items have been added yet.</p>}
          <div className="menu-grid">
            {menuItems.map((item, idx) => (
              <article key={item._id || `${item.name || 'item'}-${idx}`} className="menu-card">
                {Array.isArray(item.images) && item.images.length > 0 && (
                  <img src={item.images[0]} alt={item.name} className="menu-image" />
                )}
                {typeof item.imageUrl === 'string' && item.imageUrl && (
                  <img src={item.imageUrl} alt={item.name} className="menu-image" />
                )}
                <div className="menu-card-header">
                  <h3>{item.name}</h3>
                  {typeof item.avgRating === 'number' && (
                    <span className="badge">{item.avgRating.toFixed(1)}★</span>
                  )}
                </div>
                {item.description && <p className="muted">{item.description}</p>}
                {(typeof item.cost === 'number' || typeof item.price === 'number') && (
                  <p className="price">${Number(item.cost ?? item.price).toFixed(2)}</p>
                )}
                {typeof item.calories === 'number' && (
                  <p className="muted">{item.calories} cal</p>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="card secondary">
          <h2>Reviews & Survey</h2>
          <p>
            We&apos;ll add interactive forms here for rating each dish and completing a short visit
            survey once the backend endpoints are wired up.
          </p>
        </section>
      </main>
    </div>
  );
}

export default MenuPage;

