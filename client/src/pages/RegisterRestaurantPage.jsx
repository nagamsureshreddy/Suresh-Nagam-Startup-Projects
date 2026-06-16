import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { formatApiError } from '../utils/formatApiError.js';

const emptyMenuItem = () => ({
  name: '',
  description: '',
  ingredients: '',
  calories: '',
  price: '',
  avgRating: '',
  allergies: '',
  imageFiles: [],
  youtubeUrl: '',
  spiceLevel: 'none',
  isTrending: false
});

function RegisterRestaurantPage() {
  const navigate = useNavigate();
  const { isAuthenticated, profile, loading: authLoading } = useAuth();
  const [form, setForm] = useState({
    ownerName: '',
    restaurantName: '',
    location: '',
    description: '',
    phone: '',
    hours: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    menuItems: [emptyMenuItem()]
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleMenuItemChange = (index, field, value) => {
    setForm((prev) => {
      const updatedItems = prev.menuItems.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      );
      return { ...prev, menuItems: updatedItems };
    });
  };

  const addMenuItem = () => {
    setForm((prev) => ({ ...prev, menuItems: [...prev.menuItems, emptyMenuItem()] }));
  };

  const removeMenuItem = (index) => {
    setForm((prev) => {
      const updated = prev.menuItems.filter((_, i) => i !== index);
      return { ...prev, menuItems: updated.length ? updated : [emptyMenuItem()] };
    });
  };

  const filesToData = async (files) => {
    const readers = Array.from(files).map(
      (file) =>
        new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve({
              fileName: file.name,
              mimeType: file.type,
              data: String(reader.result || '')
            });
          reader.onerror = reject;
          reader.readAsDataURL(file);
        })
    );
    return Promise.all(readers);
  };

  const handleImageUpload = async (index, files) => {
    const imageFiles = await filesToData(files);
    handleMenuItemChange(index, 'imageFiles', imageFiles);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const payload = {
        ownerName: form.ownerName,
        restaurantName: form.restaurantName,
        location: form.location,
        description: form.description,
        phone: form.phone,
        hours: form.hours,
        address: {
          street: form.street,
          city: form.city,
          state: form.state,
          postalCode: form.postalCode
        },
        menuItems: form.menuItems.map((item) => ({
          name: item.name,
          description: item.description,
          ingredients: item.ingredients
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean),
          calories: Number(item.calories),
          price: Number(item.price),
          avgRating: Number(item.avgRating || 0),
          allergies: item.allergies
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean),
          images: item.imageFiles,
          spiceLevel: item.spiceLevel,
          isTrending: item.isTrending,
          youtubeUrl: item.youtubeUrl || ''
        }))
      };

      const res = await axios.post('/api/resturant-menu/register', payload);
      const { restaurantId, slug } = res.data;

      setSuccess(
        `Registration successful. Restaurant ID: ${restaurantId}${slug ? ` | Slug: ${slug}` : ''}`
      );
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="app-shell app-main">
        <p className="muted">Loading account…</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="app-shell">
        <header className="app-header">
          <h1>Register Your Restaurant</h1>
          <p>Sign in with a restaurant <strong>owner</strong> account to register.</p>
        </header>
        <main className="app-main">
          <section className="card">
            <p>
              <Link to="/signin" state={{ from: 'register' }}>
                Sign in
              </Link>{' '}
              or{' '}
              <Link to="/signup">create an account</Link> and choose role <strong>Owner</strong>.
            </p>
            <button type="button" className="secondary-btn" onClick={() => navigate(-1)}>
              Go back
            </button>
          </section>
        </main>
      </div>
    );
  }

  if (profile?.role !== 'owner') {
    return (
      <div className="app-shell">
        <header className="app-header">
          <h1>Register Your Restaurant</h1>
        </header>
        <main className="app-main">
          <section className="card">
            <p className="form-error" role="alert">
              Only accounts with the <strong>owner</strong> role can register a restaurant. Your role
              is <strong>{profile?.role || 'unknown'}</strong>.
            </p>
            <button type="button" className="secondary-btn" onClick={() => navigate('/')}>
              Back to home
            </button>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Register Your Restaurant</h1>
        <p>Create your QRunch website profile and publish your full menu. Signed in as owner.</p>
      </header>

      <main className="app-main">
        <section className="card">
          <form className="owner-form" onSubmit={handleSubmit}>
            <input
              name="ownerName"
              placeholder="Restaurant Owner Name"
              value={form.ownerName}
              onChange={handleChange}
              required
            />
            <input
              name="restaurantName"
              placeholder="Restaurant Name"
              value={form.restaurantName}
              onChange={handleChange}
              required
            />
            <input
              name="location"
              placeholder="Location (e.g. Downtown Seattle)"
              value={form.location}
              onChange={handleChange}
              required
            />
            <textarea
              name="description"
              placeholder="Restaurant Description"
              value={form.description}
              onChange={handleChange}
              rows={3}
            />
            <input
              name="phone"
              placeholder="Phone Number"
              value={form.phone}
              onChange={handleChange}
              required
            />
            <input
              name="hours"
              placeholder="Hours (e.g. Mon-Sun 10am-10pm)"
              value={form.hours}
              onChange={handleChange}
              required
            />
            <input
              name="street"
              placeholder="Street Address"
              value={form.street}
              onChange={handleChange}
              required
            />
            <input
              name="city"
              placeholder="City"
              value={form.city}
              onChange={handleChange}
              required
            />
            <input
              name="state"
              placeholder="State"
              value={form.state}
              onChange={handleChange}
              required
            />
            <input
              name="postalCode"
              placeholder="Postal Code"
              value={form.postalCode}
              onChange={handleChange}
              required
            />

            <div className="menu-items-section">
              <h3>Menu</h3>
              <p>Add multiple menu items below.</p>
              {form.menuItems.map((item, index) => (
                <div className="menu-item-block" key={`menu-item-${index}`}>
                  <div className="menu-item-head">
                    <h4>Item {index + 1}</h4>
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => removeMenuItem(index)}
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    placeholder="Food Name"
                    value={item.name}
                    onChange={(e) => handleMenuItemChange(index, 'name', e.target.value)}
                    required
                  />
                  <textarea
                    placeholder="Food Description"
                    value={item.description}
                    rows={2}
                    onChange={(e) => handleMenuItemChange(index, 'description', e.target.value)}
                    required
                  />
                  <input
                    placeholder="Ingredients (comma separated)"
                    value={item.ingredients}
                    onChange={(e) => handleMenuItemChange(index, 'ingredients', e.target.value)}
                  />
                  <input
                    type="number"
                    placeholder="Calories"
                    value={item.calories}
                    onChange={(e) => handleMenuItemChange(index, 'calories', e.target.value)}
                    required
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Price (USD $)"
                    value={item.price}
                    onChange={(e) => handleMenuItemChange(index, 'price', e.target.value)}
                    required
                  />
                  <input
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    placeholder="Rating out of 5 (e.g. 4.5)"
                    value={item.avgRating}
                    onChange={(e) => handleMenuItemChange(index, 'avgRating', e.target.value)}
                  />
                  <input
                    placeholder="Allergies (comma separated)"
                    value={item.allergies}
                    onChange={(e) => handleMenuItemChange(index, 'allergies', e.target.value)}
                  />
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => handleImageUpload(index, e.target.files || [])}
                  />
                  {item.imageFiles.length > 0 && (
                    <p className="muted">{item.imageFiles.length} image(s) selected</p>
                  )}
                  <div
                    className={
                      item.imageFiles.length === 0 ? 'menu-item-youtube-spotlight' : 'menu-item-youtube-wrap'
                    }
                  >
                    <label className="menu-item-youtube-label">
                      YouTube or Shorts link (optional)
                      <input
                        type="url"
                        inputMode="url"
                        placeholder="https://www.youtube.com/shorts/… or watch?v=…"
                        value={item.youtubeUrl}
                        onChange={(e) => handleMenuItemChange(index, 'youtubeUrl', e.target.value)}
                      />
                    </label>
                    <p className="muted menu-item-youtube-hint">
                      If you don&apos;t add photos, guests can play this clip on your menu instead.
                    </p>
                  </div>
                  <select
                    value={item.spiceLevel}
                    onChange={(e) => handleMenuItemChange(index, 'spiceLevel', e.target.value)}
                  >
                    <option value="none">No Spice</option>
                    <option value="mild">Mild</option>
                    <option value="medium">Medium</option>
                    <option value="hot">Hot</option>
                  </select>
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={item.isTrending}
                      onChange={(e) => handleMenuItemChange(index, 'isTrending', e.target.checked)}
                    />
                    Trending Item
                  </label>
                </div>
              ))}

              <button type="button" className="secondary-btn" onClick={addMenuItem}>
                + Add Another Menu Item
              </button>
            </div>

            <div className="owner-actions">
              <button type="submit" disabled={loading}>
                {loading ? 'Registering...' : 'Submit Registration'}
              </button>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => navigate('/')}
                disabled={loading}
              >
                Back to Home
              </button>
            </div>
          </form>

          {error && <p className="form-error">{error}</p>}
          {success && (
            <div className="form-success-wrap">
              <p className="form-success">{success}</p>
              <p>
                <Link to="/profile">View your menu on your profile</Link>
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default RegisterRestaurantPage;

