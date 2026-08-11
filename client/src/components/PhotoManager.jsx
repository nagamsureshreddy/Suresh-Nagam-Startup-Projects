import { useState } from 'react';
import { api } from '../utils/api';
import './PhotoManager.css';

export default function PhotoManager({ photos = [], onUpdate, maxPhotos = 5 }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (photos.length >= maxPhotos) {
      setError(`Maximum ${maxPhotos} photos allowed`);
      return;
    }

    setUploading(true);
    setError('');
    try {
      await api.uploadPhoto(file);
      onUpdate();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (photoId) => {
    try {
      await api.deletePhoto(photoId);
      onUpdate();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSetPrimary = async (photoId) => {
    try {
      await api.setPrimaryPhoto(photoId);
      onUpdate();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="photo-manager">
      <h3>Profile Photos <span className="photo-count">({photos.length}/{maxPhotos})</span></h3>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="photo-grid">
        {photos.map((photo) => (
          <div key={photo.id} className={`photo-item ${photo.is_primary ? 'primary' : ''}`}>
            <img src={photo.photo_url} alt="Profile" />
            {photo.is_primary && <span className="primary-badge">Primary</span>}
            <div className="photo-actions">
              {!photo.is_primary && (
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleSetPrimary(photo.id)}>
                  Set Primary
                </button>
              )}
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleDelete(photo.id)}>
                Remove
              </button>
            </div>
          </div>
        ))}

        {photos.length < maxPhotos && (
          <label className="photo-upload">
            <input type="file" accept="image/*" onChange={handleUpload} disabled={uploading} />
            <span>{uploading ? 'Uploading...' : '+ Add Photo'}</span>
          </label>
        )}
      </div>
    </div>
  );
}
