import { Link } from 'react-router-dom';
import './Admin.css';

export default function AdminDashboard() {
  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h1>Admin Dashboard</h1>
          <p>Manage matrimony profiles, search members, and create new accounts.</p>
        </div>
      </div>
      <div className="page-content">
        <div className="container">
          <div className="admin-cards">
            <Link to="/admin/profiles" className="admin-card card">
              <span className="admin-card-icon">🔍</span>
              <h3>Browse & Search Profiles</h3>
              <p>Search all profiles by name and view complete details including account information.</p>
            </Link>
            <Link to="/admin/create-profile" className="admin-card card">
              <span className="admin-card-icon">➕</span>
              <h3>Create New Profile</h3>
              <p>Create a user account and bride or groom profile in one step.</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
