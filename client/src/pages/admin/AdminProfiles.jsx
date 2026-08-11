import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../utils/api';
import './Admin.css';

export default function AdminProfiles() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProfiles = (term = query) => {
    setLoading(true);
    setError('');
    api.adminSearchProfiles(term)
      .then((data) => setProfiles(data.profiles || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProfiles('');
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    setQuery(search);
    loadProfiles(search);
  };

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h1>All Profiles</h1>
          <p>Search by name to find and review any profile.</p>
        </div>
      </div>
      <div className="page-content">
        <div className="container">
          <div className="admin-toolbar card">
            <form className="admin-search-form" onSubmit={handleSearch}>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by full name..."
              />
              <button type="submit" className="btn btn-primary btn-sm">Search</button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => { setSearch(''); setQuery(''); loadProfiles(''); }}
              >
                Clear
              </button>
            </form>
            <Link to="/admin/create-profile" className="btn btn-gold btn-sm">+ Create Profile</Link>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <div className="loading-page">
              <span className="loading-spinner" />
              <p>Loading profiles...</p>
            </div>
          ) : profiles.length === 0 ? (
            <div className="card admin-empty">No profiles found.</div>
          ) : (
            <div className="admin-table-wrap card">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Age</th>
                    <th>Location</th>
                    <th>Account Email</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {profiles.map((profile) => (
                    <tr key={profile.id}>
                      <td>{profile.full_name}</td>
                      <td>{profile.profile_type}</td>
                      <td>{profile.age ?? '—'}</td>
                      <td>{[profile.city, profile.state].filter(Boolean).join(', ') || '—'}</td>
                      <td>{profile.account?.email || '—'}</td>
                      <td>
                        <Link to={`/admin/profiles/${profile.id}`} className="btn btn-primary btn-sm">
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
