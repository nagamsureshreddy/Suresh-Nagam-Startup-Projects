import { useState } from 'react';

const SPICE_OPTIONS = [
  { value: 'none', label: 'No spice' },
  { value: 'mild', label: 'Mild' },
  { value: 'medium', label: 'Medium' },
  { value: 'hot', label: 'Hot' }
];

function defaultSpice(item) {
  const s = item?.spiceLevel;
  return SPICE_OPTIONS.some((o) => o.value === s) ? s : 'none';
}

function MenuItemAddRow({
  item,
  itemId,
  priceNum,
  onAdd,
  disabled = false,
  canAdd = true,
  inCartQty = 0
}) {
  const [quantity, setQuantity] = useState(1);
  const [spiceLevel, setSpiceLevel] = useState(() => defaultSpice(item));
  const [hint, setHint] = useState('');

  const handleAdd = () => {
    if (disabled) {
      setHint('Sign in with a customer account to add items.');
      return;
    }
    if (!canAdd) {
      setHint('Sign in with a customer account to add items.');
      return;
    }
    if (Number.isNaN(priceNum)) {
      setHint('This item cannot be added.');
      return;
    }
    const qty = Math.max(1, Math.floor(Number(quantity)) || 1);
    onAdd({
      menuItemId: String(itemId),
      name: item.name || 'Item',
      unitPrice: priceNum,
      quantity: qty,
      spiceLevel
    });
    setHint('Added to cart — check Your cart above or keep browsing.');
    setTimeout(() => setHint(''), 2000);
  };

  return (
    <div className="menu-item-add-row">
      <div className="menu-item-add-head">
        <p className="menu-item-add-title">Add to cart</p>
        {inCartQty > 0 && <span className="menu-item-in-cart-badge">{inCartQty} in cart</span>}
      </div>
      <div className="menu-item-add-controls">
        <label className="menu-item-add-field">
          <span className="menu-item-add-label">Qty</span>
          <input
            type="number"
            min={1}
            max={99}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="menu-item-add-qty"
          />
        </label>
        <label className="menu-item-add-field menu-item-add-field--spice">
          <span className="menu-item-add-label">Spice</span>
          <select
            value={spiceLevel}
            onChange={(e) => setSpiceLevel(e.target.value)}
            className="menu-item-add-select"
          >
            {SPICE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="menu-item-add-btn"
          onClick={handleAdd}
          disabled={!canAdd || disabled || Number.isNaN(priceNum)}
        >
          Add
        </button>
      </div>
      {hint && <p className="menu-item-add-hint">{hint}</p>}
    </div>
  );
}

export default MenuItemAddRow;
