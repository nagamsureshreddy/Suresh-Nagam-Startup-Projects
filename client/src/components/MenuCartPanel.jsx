import OrderTotals from './OrderTotals.jsx';

function formatMoney(n) {
  return `$${Number(n).toFixed(2)}`;
}

function spiceLabel(level) {
  if (!level || level === 'none') return 'No spice';
  return String(level);
}

function MenuCartPanel({
  cart,
  cartCount,
  tableNumber,
  onRemoveLine,
  onQuantityChange,
  onReview,
  reviewDisabled,
  restaurantState = ''
}) {
  const subtotal = cart.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

  return (
    <section className="menu-cart-panel" aria-label="Your cart">
      <div className="menu-cart-panel-head">
        <h2 className="menu-cart-panel-title">Your cart</h2>
        <span className="menu-cart-panel-count">{cartCount} item(s)</span>
      </div>

      {cart.length === 0 ? (
        <p className="muted menu-cart-empty">
          Nothing in your cart yet. Scroll the menu below, pick qty and spice, then tap <strong>Add</strong> on
          each dish you want.
        </p>
      ) : (
        <>
          <ul className="menu-cart-lines">
            {cart.map((line) => (
              <li key={line.cartKey} className="menu-cart-line">
                <div className="menu-cart-line-main">
                  <span className="menu-cart-line-name">{line.name}</span>
                  <span className="menu-cart-line-meta">
                    {spiceLabel(line.spiceLevel)} · {formatMoney(line.unitPrice)} each
                  </span>
                </div>
                <div className="menu-cart-line-actions">
                  <label className="menu-cart-qty-label">
                    <span className="menu-cart-qty-text">Qty</span>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      className="menu-cart-qty-input"
                      value={line.quantity}
                      onChange={(e) => onQuantityChange(line.cartKey, e.target.value)}
                      aria-label={`Quantity for ${line.name}`}
                    />
                  </label>
                  <span className="menu-cart-line-total">{formatMoney(line.unitPrice * line.quantity)}</span>
                  <button
                    type="button"
                    className="menu-cart-remove"
                    onClick={() => onRemoveLine(line.cartKey)}
                    aria-label={`Remove ${line.name} from cart`}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="menu-cart-footer">
            <OrderTotals subtotal={subtotal} restaurantState={restaurantState} className="menu-cart-order-totals" />
            <button
              type="button"
              className="menu-cart-review-btn"
              disabled={reviewDisabled}
              onClick={onReview}
            >
              Review &amp; submit
            </button>
          </div>
        </>
      )}

      {cart.length > 0 && !tableNumber.trim() && (
        <p className="menu-cart-table-warn">Enter your <strong>table #</strong> above to submit.</p>
      )}
    </section>
  );
}

export default MenuCartPanel;
