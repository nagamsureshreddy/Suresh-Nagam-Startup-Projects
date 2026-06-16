import { useEffect, useState } from 'react';
import axios from 'axios';
import { formatApiError } from '../utils/formatApiError.js';

function emptyMenuDraft() {
  return {
    _id: '',
    name: '',
    description: '',
    ingredients: '',
    calories: '',
    price: '',
    avgRating: '',
    allergies: '',
    youtubeUrl: '',
    spiceLevel: 'none',
    isTrending: false,
    imageIds: [],
    imageFiles: []
  };
}

function menuRowToDraft(item) {
  return {
    _id: item._id ? String(item._id) : '',
    name: item.name || '',
    description: item.description || '',
    ingredients: Array.isArray(item.ingredients) ? item.ingredients.join(', ') : '',
    calories: item.calories != null && !Number.isNaN(Number(item.calories)) ? String(item.calories) : '',
    price: item.price != null && !Number.isNaN(Number(item.price)) ? String(item.price) : '',
    avgRating:
      item.avgRating != null && !Number.isNaN(Number(item.avgRating)) ? String(item.avgRating) : '',
    allergies: Array.isArray(item.allergies) ? item.allergies.join(', ') : '',
    spiceLevel: item.spiceLevel || 'none',
    isTrending: Boolean(item.isTrending),
    imageIds: Array.isArray(item.imageIds) ? [...item.imageIds] : [],
    imageFiles: [],
    youtubeUrl: item.youtubeUrl || ''
  };
}

function restaurantEntryToDraft(rest, items) {
  return {
    ownerName: rest?.ownerName || '',
    restaurantName: rest?.name || '',
    location: rest?.location || '',
    description: rest?.description || '',
    phone: rest?.phone || '',
    hours: rest?.hours || '',
    street: rest?.address?.street || '',
    city: rest?.address?.city || '',
    state: rest?.address?.state || '',
    postalCode: rest?.address?.postalCode || '',
    menuItems: (items || []).length ? (items || []).map(menuRowToDraft) : [emptyMenuDraft()]
  };
}

async function filesToData(files) {
  const readers = Array.from(files || []).map(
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
}

function ProfileRestaurantEditor({ restaurantId, entry, onCancel, onSaved }) {
  const { restaurant, items } = entry;
  const [form, setForm] = useState(() => restaurantEntryToDraft(restaurant, items));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(restaurantEntryToDraft(restaurant, items));
    setError('');
  }, [restaurantId, restaurant, items]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleMenuItemChange = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    }));
  };

  const addMenuItem = () => {
    setForm((prev) => ({ ...prev, menuItems: [...prev.menuItems, emptyMenuDraft()] }));
  };

  const removeMenuItem = (index) => {
    setForm((prev) => {
      const next = prev.menuItems.filter((_, i) => i !== index);
      return { ...prev, menuItems: next.length ? next : [emptyMenuDraft()] };
    });
  };

  const handleImageUpload = async (index, files) => {
    const imageFiles = await filesToData(files);
    setForm((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((row, i) =>
        i === index ? { ...row, imageFiles: [...row.imageFiles, ...imageFiles] } : row
      )
    }));
  };

  const clearNewImages = (index) => {
    handleMenuItemChange(index, 'imageFiles', []);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ownerName: form.ownerName.trim(),
        restaurantName: form.restaurantName.trim(),
        location: form.location.trim(),
        description: form.description.trim(),
        phone: form.phone.trim(),
        hours: form.hours.trim(),
        address: {
          street: form.street.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          postalCode: form.postalCode.trim()
        },
        menuItems: form.menuItems.map((row) => ({
          _id: row._id || undefined,
          name: row.name.trim(),
          description: row.description.trim(),
          ingredients: row.ingredients
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean),
          calories: Number(row.calories),
          price: Number(row.price),
          avgRating: Number(row.avgRating || 0),
          allergies: row.allergies
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean),
          imageIds: row.imageIds,
          images: row.imageFiles,
          spiceLevel: row.spiceLevel,
          isTrending: row.isTrending,
          youtubeUrl: row.youtubeUrl || ''
        }))
      };

      await axios.patch(`/api/resturant-menu/restaurant/${encodeURIComponent(restaurantId)}`, payload);
      onSaved();
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="owner-form profile-restaurant-form" onSubmit={handleSubmit}>
      <input
        name="ownerName"
        placeholder="Restaurant owner name"
        value={form.ownerName}
        onChange={handleChange}
        required
      />
      <input
        name="restaurantName"
        placeholder="Restaurant name"
        value={form.restaurantName}
        onChange={handleChange}
        required
      />
      <input
        name="location"
        placeholder="Location"
        value={form.location}
        onChange={handleChange}
        required
      />
      <textarea
        name="description"
        placeholder="Restaurant description"
        value={form.description}
        onChange={handleChange}
        rows={2}
      />
      <input name="phone" placeholder="Phone" value={form.phone} onChange={handleChange} required />
      <input name="hours" placeholder="Hours" value={form.hours} onChange={handleChange} required />
      <input name="street" placeholder="Street" value={form.street} onChange={handleChange} required />
      <input name="city" placeholder="City" value={form.city} onChange={handleChange} required />
      <input name="state" placeholder="State" value={form.state} onChange={handleChange} required />
      <input
        name="postalCode"
        placeholder="Postal code"
        value={form.postalCode}
        onChange={handleChange}
        required
      />

      <div className="menu-items-section">
        <h4>Menu items</h4>
        {form.menuItems.map((item, index) => (
          <div className="menu-item-block" key={item._id ? String(item._id) : `new-${index}`}>
            <div className="menu-item-head">
              <h5>Item {index + 1}</h5>
              <button type="button" className="secondary-btn" onClick={() => removeMenuItem(index)}>
                Remove
              </button>
            </div>
            <input
              placeholder="Food name"
              value={item.name}
              onChange={(e) => handleMenuItemChange(index, 'name', e.target.value)}
              required
            />
            <textarea
              placeholder="Description"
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
              placeholder="Price (USD)"
              value={item.price}
              onChange={(e) => handleMenuItemChange(index, 'price', e.target.value)}
              required
            />
            <input
              type="number"
              min="0"
              max="5"
              step="0.1"
              placeholder="Rating (0–5)"
              value={item.avgRating}
              onChange={(e) => handleMenuItemChange(index, 'avgRating', e.target.value)}
            />
            <input
              placeholder="Allergies (comma separated)"
              value={item.allergies}
              onChange={(e) => handleMenuItemChange(index, 'allergies', e.target.value)}
            />
            <select
              value={item.spiceLevel}
              onChange={(e) => handleMenuItemChange(index, 'spiceLevel', e.target.value)}
            >
              <option value="none">No spice</option>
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
              Trending
            </label>
            <p className="muted profile-image-hint">
              Existing photos are kept automatically. Add more below, or clear new uploads before saving.
            </p>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handleImageUpload(index, e.target.files || [])}
            />
            {item.imageFiles.length > 0 && (
              <p className="muted">
                {item.imageFiles.length} new image(s){' '}
                <button type="button" className="linkish-btn" onClick={() => clearNewImages(index)}>
                  Clear new images
                </button>
              </p>
            )}
            {item.imageIds.length > 0 && (
              <p className="muted">
                <button type="button" className="linkish-btn" onClick={() => handleMenuItemChange(index, 'imageIds', [])}>
                  Remove all saved photos
                </button>
              </p>
            )}
            <div
              className={
                item.imageIds.length === 0 && item.imageFiles.length === 0
                  ? 'menu-item-youtube-spotlight'
                  : 'menu-item-youtube-wrap'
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
                When this dish has no photos, guests see a play button for this clip on the menu.
              </p>
            </div>
          </div>
        ))}
        <button type="button" className="secondary-btn" onClick={addMenuItem}>
          + Add menu item
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="owner-actions">
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save restaurant & menu'}
        </button>
        <button type="button" className="secondary-btn" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export default ProfileRestaurantEditor;
