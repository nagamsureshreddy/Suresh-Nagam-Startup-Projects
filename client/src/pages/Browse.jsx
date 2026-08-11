import { useEffect, useState } from 'react';
import { api } from '../utils/api';
import ProfileCard from '../components/ProfileCard';
import './Browse.css';

export default function Browse() {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    profile_type: '',
    min_age: '',
    max_age: '',
    location: '',
    religion: '',
    community: '',
  });

  const fetchProfiles = (currentFilters = filters) => {
    setLoading(true);
    setError('');
    api.browseProfiles(currentFilters)
      .then((data) => setProfiles(data.profiles || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProfiles();
  }, []);

  const handleFilterChange = (e) => {
    setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    fetchProfiles(filters);
  };

  const handleClearFilters = () => {
    const cleared = { profile_type: '', min_age: '', max_age: '', location: '', religion: '', community: '' };
    setFilters(cleared);
    fetchProfiles(cleared);
  };

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h1>Browse Profiles</h1>
          <p>Discover compatible bride and groom profiles.</p>
        </div>
      </div>

      <div className="page-content">
        <div className="container">
          <form className="filters-card card" onSubmit={handleApplyFilters}>
            <h3>Filters</h3>
            <div className="filters-grid">
              <div className="form-group">
                <label>Profile Type</label>
                <select name="profile_type" value={filters.profile_type} onChange={handleFilterChange}>
                  <option value="">All</option>
                  <option value="bride">Bride</option>
                  <option value="groom">Groom</option>
                </select>
              </div>
              <div className="form-group">
                <label>Min Age</label>
                <input type="number" name="min_age" value={filters.min_age} onChange={handleFilterChange} placeholder="18" min="18" />
              </div>
              <div className="form-group">
                <label>Max Age</label>
                <input type="number" name="max_age" value={filters.max_age} onChange={handleFilterChange} placeholder="60" max="99" />
              </div>
              <div className="form-group">
                <label>Location</label>
                <input name="location" value={filters.location} onChange={handleFilterChange} placeholder="City, state, or country" />
              </div>
              <div className="form-group">
                <label>Religion</label>
                <input name="religion" value={filters.religion} onChange={handleFilterChange} placeholder="Religion" />
              </div>
              <div className="form-group">
                <label>Community</label>
                <input name="community" value={filters.community} onChange={handleFilterChange} placeholder="Community" />
              </div>
            </div>
            <div className="filters-actions">
              <button type="submit" className="btn btn-primary btn-sm">Apply Filters</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleClearFilters}>Clear</button>
            </div>
          </form>

          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <div className="loading-page">
              <span className="loading-spinner" />
              <p>Loading profiles...</p>
            </div>
          ) : profiles.length === 0 ? (
            <div className="empty-state card">
              <h3>No profiles found</h3>
              <p>Try adjusting your filters or check back later.</p>
            </div>
          ) : (
            <div className="profiles-grid">
              {profiles.map((profile) => (
                <ProfileCard key={profile.id} profile={profile} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
