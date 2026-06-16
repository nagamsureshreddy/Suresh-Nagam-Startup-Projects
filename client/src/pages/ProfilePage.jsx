import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { formatApiError } from '../utils/formatApiError.js';
import ProfileRestaurantEditor from '../components/ProfileRestaurantEditor.jsx';
import OwnerIncomingOrdersPanel from '../components/OwnerIncomingOrdersPanel.jsx';

function toUrlName(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function itemThumb(item) {
  if (Array.isArray(item.images) && item.images[0]) return item.images[0];
  if (typeof item.imageUrl === 'string' && item.imageUrl) return item.imageUrl;
  return null;
}

function ProfilePage() {
  const navigate = useNavigate();
  const { profile, loading: authLoading, isAuthenticated, logout, applyAuthPayload } = useAuth();
  const [myMenus, setMyMenus] = useState([]);
  const [menusLoading, setMenusLoading] = useState(false);
  const [menusError, setMenusError] = useState('');
  const [menuReloadTick, setMenuReloadTick] = useState(0);

  const [accountEditing, setAccountEditing] = useState(false);
  const [accountForm, setAccountForm] = useState({
    ownerName: '',
    username: '',
    email: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [accountSaving, setAccountSaving] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [accountSuccess, setAccountSuccess] = useState('');

  const [editingRestaurantId, setEditingRestaurantId] = useState(null);

  const [myOrders, setMyOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  const loadMyOrders = useCallback(async () => {
    if (!isAuthenticated || profile?.role !== 'customer') {
      setMyOrders([]);
      return;
    }
    try {
      setOrdersLoading(true);
      setOrdersError('');
      const res = await axios.get('/api/orders/my');
      setMyOrders(res.data.orders || []);
    } catch (err) {
      setOrdersError(formatApiError(err));
      setMyOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, [isAuthenticated, profile?.role]);

  useEffect(() => {
    loadMyOrders();
  }, [loadMyOrders]);

  const loadMyMenus = useCallback(async () => {
    if (!isAuthenticated || profile?.role !== 'owner') {
      setMyMenus([]);
      return;
    }
    try {
      setMenusLoading(true);
      setMenusError('');
      const res = await axios.get('/api/resturant-menu/my');
      setMyMenus(res.data.restaurants || []);
    } catch (err) {
      setMenusError(formatApiError(err));
      setMyMenus([]);
    } finally {
      setMenusLoading(false);
    }
  }, [isAuthenticated, profile?.role]);

  useEffect(() => {
    loadMyMenus();
  }, [loadMyMenus, menuReloadTick]);

  const openAccountEdit = () => {
    if (!profile) return;
    setAccountSuccess('');
    setAccountForm({
      ownerName: profile.ownerName || '',
      username: profile.username || '',
      email: profile.email || '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    setAccountError('');
    setAccountSuccess('');
    setAccountEditing(true);
  };

  const saveAccount = async (e) => {
    e.preventDefault();
    setAccountError('');
    setAccountSuccess('');
    if (accountForm.newPassword || accountForm.confirmPassword) {
      if (accountForm.newPassword !== accountForm.confirmPassword) {
        setAccountError('New password and confirmation do not match.');
        return;
      }
    }
    setAccountSaving(true);
    try {
      const body = {
        ownerName: accountForm.ownerName.trim(),
        username: accountForm.username.trim(),
        email: accountForm.email.trim()
      };
      if (accountForm.newPassword) {
        body.currentPassword = accountForm.currentPassword;
        body.newPassword = accountForm.newPassword;
      }
      const res = await axios.patch('/api/auth/profile', body);
      applyAuthPayload(res.data);
      setAccountEditing(false);
      setAccountSuccess('Profile saved.');
    } catch (err) {
      setAccountError(formatApiError(err));
    } finally {
      setAccountSaving(false);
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
          <h1>Profile</h1>
          <p>Sign in to see your account and menu.</p>
        </header>
        <main className="app-main">
          <section className="card">
            <p>
              <Link to="/signin" state={{ from: 'profile' }}>
                Sign in
              </Link>{' '}
              or <Link to="/signup">create an account</Link>.
            </p>
            <button type="button" className="secondary-btn" onClick={() => navigate('/')}>
              Home
            </button>
          </section>
        </main>
      </div>
    );
  }

  const isOwner = profile?.role === 'owner';
  const isCustomer = profile?.role === 'customer';

  return (
    <div className="app-shell">
      <header className="app-header">
        <nav className="top-nav">
          <div className="top-nav-left">
            <button type="button" className="secondary-btn" onClick={() => navigate('/')}>
              Home
            </button>
            {isOwner && (
              <button type="button" className="secondary-btn" onClick={() => navigate('/register-restaurant')}>
                Add another restaurant
              </button>
            )}
          </div>
          <button type="button" className="secondary-btn" onClick={() => logout()}>
            Sign out
          </button>
        </nav>
        <div className="brand-wrap">
          <div className="logo-mark" aria-hidden="true">
            QR
          </div>
          <div>
            <h1>Your profile</h1>
            <p>Signed in as {profile.ownerName || profile.username || profile.email}.</p>
          </div>
        </div>
      </header>

      <main className="app-main profile-main">
        <section className="card">
          <div className="profile-section-head">
            <h2>Account</h2>
            {!accountEditing ? (
              <button type="button" className="secondary-btn" onClick={openAccountEdit}>
                Edit
              </button>
            ) : null}
          </div>
          {accountSuccess && !accountEditing && <p className="form-success profile-account-toast">{accountSuccess}</p>}

          {!accountEditing ? (
            <>
              {profile.username && (
                <p>
                  <span className="muted">Username</span> @{profile.username}
                </p>
              )}
              {profile.email && (
                <p>
                  <span className="muted">Email</span> {profile.email}
                </p>
              )}
              {profile.ownerName && (
                <p>
                  <span className="muted">Display name</span> {profile.ownerName}
                </p>
              )}
              <p>
                <span className="muted">Role</span> {profile.role || '—'}
              </p>
            </>
          ) : (
            <form className="owner-form profile-account-form" onSubmit={saveAccount}>
              <label className="profile-label">
                Display name
                <input
                  value={accountForm.ownerName}
                  onChange={(e) => setAccountForm((f) => ({ ...f, ownerName: e.target.value }))}
                  autoComplete="name"
                />
              </label>
              <label className="profile-label">
                Username
                <input
                  value={accountForm.username}
                  onChange={(e) => setAccountForm((f) => ({ ...f, username: e.target.value }))}
                  autoComplete="username"
                  required
                  minLength={3}
                />
              </label>
              <label className="profile-label">
                Email
                <input
                  type="email"
                  value={accountForm.email}
                  onChange={(e) => setAccountForm((f) => ({ ...f, email: e.target.value }))}
                  autoComplete="email"
                  required
                />
              </label>
              <p className="muted profile-password-note">Change password (optional)</p>
              <label className="profile-label">
                Current password
                <input
                  type="password"
                  value={accountForm.currentPassword}
                  onChange={(e) => setAccountForm((f) => ({ ...f, currentPassword: e.target.value }))}
                  autoComplete="current-password"
                />
              </label>
              <label className="profile-label">
                New password
                <input
                  type="password"
                  value={accountForm.newPassword}
                  onChange={(e) => setAccountForm((f) => ({ ...f, newPassword: e.target.value }))}
                  autoComplete="new-password"
                />
              </label>
              <label className="profile-label">
                Confirm new password
                <input
                  type="password"
                  value={accountForm.confirmPassword}
                  onChange={(e) => setAccountForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                  autoComplete="new-password"
                />
              </label>
              {accountError && <p className="form-error">{accountError}</p>}
              <div className="owner-actions">
                <button type="submit" disabled={accountSaving}>
                  {accountSaving ? 'Saving…' : 'Save account'}
                </button>
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={accountSaving}
                  onClick={() => {
                    setAccountEditing(false);
                    setAccountError('');
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>

        {isOwner && (
          <>
            <OwnerIncomingOrdersPanel />
            <section className="card secondary">
            <div className="profile-section-head">
              <h2>Your restaurants & menus</h2>
            </div>
            <p className="muted">
              Edit your listing and dishes here, or open the public menu to preview what customers see.
            </p>
            {menusLoading && <p className="muted">Loading your menus…</p>}
            {menusError && <p className="form-error">{menusError}</p>}
            {!menusLoading && !menusError && myMenus.length === 0 && (
              <p>
                No restaurant on file yet.{' '}
                <Link to="/register-restaurant">Register your restaurant</Link> to publish a menu.
              </p>
            )}
            {!menusLoading &&
              myMenus.map(({ restaurant, items }) => {
                const rid = restaurant?._id;
                const urlName = toUrlName(restaurant?.name) || 'restaurant';
                const menuHref = rid ? `/menu/${encodeURIComponent(urlName)}?id=${encodeURIComponent(rid)}` : '#';
                const isEditing = rid && editingRestaurantId === String(rid);

                if (isEditing) {
                  return (
                    <div key={String(rid)} className="profile-menu-block profile-menu-block--editing">
                      <div className="profile-menu-block-head">
                        <h3>Edit restaurant</h3>
                      </div>
                      <ProfileRestaurantEditor
                        restaurantId={String(rid)}
                        entry={{ restaurant, items }}
                        onCancel={() => setEditingRestaurantId(null)}
                        onSaved={() => {
                          setEditingRestaurantId(null);
                          setMenuReloadTick((t) => t + 1);
                        }}
                      />
                    </div>
                  );
                }

                return (
                  <div key={String(rid)} className="profile-menu-block">
                    <div className="profile-menu-block-head">
                      <h3>{restaurant?.name || 'Restaurant'}</h3>
                      <div className="profile-menu-actions">
                        {rid && (
                          <Link to={menuHref} className="profile-menu-open-link">
                            Open public menu
                          </Link>
                        )}
                        {rid && (
                          <button type="button" className="secondary-btn" onClick={() => setEditingRestaurantId(String(rid))}>
                            Edit restaurant & menu
                          </button>
                        )}
                      </div>
                    </div>
                    {restaurant?.location && <p className="muted">{restaurant.location}</p>}
                    <ul className="profile-menu-item-list">
                      {(items || []).map((item, idx) => {
                        const thumb = itemThumb(item);
                        const price = typeof item.price === 'number' ? item.price : Number(item.price);
                        return (
                          <li key={item._id ? String(item._id) : `item-${idx}`} className="profile-menu-item-row">
                            {thumb ? (
                              <img src={thumb} alt="" className="profile-menu-thumb" />
                            ) : (
                              <div className="profile-menu-thumb profile-menu-thumb--empty" aria-hidden="true" />
                            )}
                            <div className="profile-menu-item-meta">
                              <span className="profile-menu-item-name">{item.name}</span>
                              {!Number.isNaN(price) && (
                                <span className="profile-menu-item-price">${price.toFixed(2)}</span>
                              )}
                              {item.description && (
                                <span className="profile-menu-item-desc">{item.description}</span>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </section>
          </>
        )}

        {!isOwner && (
          <section className="card secondary">
            <h2>Your restaurant orders</h2>
            {isCustomer ? (
              <>
                <p className="muted">
                  Orders you place while signed in as a customer appear here. Find a restaurant on{' '}
                  <Link to="/">home</Link>, open its menu, and use <strong>Create order</strong>.
                </p>
                {ordersLoading && <p className="muted">Loading orders…</p>}
                {ordersError && <p className="form-error">{ordersError}</p>}
                {!ordersLoading && !ordersError && myOrders.length === 0 && (
                  <p className="muted">No orders yet.</p>
                )}
                {!ordersLoading &&
                  myOrders.map((order) => {
                    const rid = order.restaurantId;
                    const urlName = toUrlName(order.restaurantName) || 'restaurant';
                    const menuHref = rid
                      ? `/menu/${encodeURIComponent(urlName)}?id=${encodeURIComponent(rid)}`
                      : '#';
                    const when = order.createdAt
                      ? new Date(order.createdAt).toLocaleString()
                      : '';
                    return (
                      <div key={String(order._id)} className="customer-order-card">
                        <div className="customer-order-card-head">
                          <h3>{order.restaurantName || 'Restaurant'}</h3>
                          <span className="customer-order-status">{order.status || 'pending'}</span>
                        </div>
                        <p className="muted customer-order-meta">
                          Table {order.tableNumber} · {when} · {order.items?.length || 0} line(s)
                        </p>
                        <p className="customer-order-total">
                          Subtotal ${Number(order.subtotalAmount ?? order.totalAmount ?? 0).toFixed(2)}
                          {Number(order.taxAmount) > 0 && (
                            <>
                              {' '}
                              · Tax ${Number(order.taxAmount).toFixed(2)}
                              {order.taxRatePercent ? ` (${order.taxRatePercent}%)` : ''}
                            </>
                          )}
                          <br />
                          Total <strong>${Number(order.totalAmount || 0).toFixed(2)}</strong>
                        </p>
                        {rid && (
                          <Link to={menuHref} className="profile-menu-open-link">
                            Order again
                          </Link>
                        )}
                      </div>
                    );
                  })}
              </>
            ) : (
              <p className="muted">
                Sign up with role <strong>Customer</strong> to place orders at restaurants and see them
                here. <Link to="/signup">Create customer account</Link>
              </p>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default ProfilePage;
