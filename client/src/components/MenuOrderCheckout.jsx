import { useEffect, useState } from 'react';
import axios from 'axios';
import { formatApiError } from '../utils/formatApiError.js';
import OrderTotals from './OrderTotals.jsx';

function MenuOrderCheckout({
  open,
  onClose,
  restaurantId,
  tableNumber,
  cart,
  profile,
  restaurantState = '',
  onSuccess
}) {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (profile?.role === 'customer') {
      setCustomerName(profile.ownerName || '');
      setCustomerEmail(profile.email || '');
    }
  }, [open, profile]);

  if (!open) return null;

  const subtotal = cart.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const name = customerName.trim();
    const email = customerEmail.trim();
    const phone = customerPhone.trim();

    if (!String(tableNumber || '').trim()) {
      setError('Enter your table number at the top before submitting.');
      return;
    }
    if (!name) {
      setError('Enter your name.');
      return;
    }
    if (!email && !phone) {
      setError('Enter an email or phone number.');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post('/api/orders', {
        restaurantId,
        tableNumber: tableNumber.trim(),
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        items: cart.map((line) => ({
          menuItemId: line.menuItemId,
          quantity: line.quantity,
          spiceLevel: line.spiceLevel
        }))
      });
      onSuccess();
      setCustomerName('');
      setCustomerEmail('');
      setCustomerPhone('');
      onClose();
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="menu-order-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="menu-order-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-order-checkout-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="menu-order-modal-head">
          <h2 id="menu-order-checkout-title">Submit order</h2>
          <button type="button" className="menu-order-modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <p className="muted menu-order-modal-meta">
          Table <strong>{tableNumber}</strong> · {cart.length} line(s)
        </p>

        <ul className="menu-order-cart-list">
          {cart.map((line) => (
            <li key={line.cartKey}>
              <span className="menu-order-cart-name">{line.name}</span>
              <span className="menu-order-cart-detail">
                Qty {line.quantity} · {line.spiceLevel === 'none' ? 'No spice' : line.spiceLevel} · $
                {(line.unitPrice * line.quantity).toFixed(2)}
              </span>
            </li>
          ))}
        </ul>
        <OrderTotals subtotal={subtotal} restaurantState={restaurantState} className="menu-order-modal-totals" />

        <form className="menu-order-checkout-form" onSubmit={handleSubmit}>
          <label className="menu-order-label">
            Your name
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              required
              autoComplete="name"
            />
          </label>
          <label className="menu-order-label">
            Email
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              autoComplete="email"
              placeholder="Optional if phone provided"
            />
          </label>
          <label className="menu-order-label">
            Phone
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              autoComplete="tel"
              placeholder="Optional if email provided"
            />
          </label>
          <p className="muted menu-order-contact-hint">
            {profile?.role === 'customer'
              ? 'Your account email is saved with this order. Add a phone number if you want the restaurant to call you.'
              : 'Provide email or phone so the restaurant can reach you.'}
          </p>
          {error && <p className="form-error">{error}</p>}
          <div className="menu-order-modal-actions">
            <button type="submit" disabled={submitting || cart.length === 0}>
              {submitting ? 'Submitting…' : 'Submit order'}
            </button>
            <button type="button" className="secondary-btn" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default MenuOrderCheckout;
