const PREFIX = 'qrunch_menu_cart_v1';

export function cartStorageKey(restaurantId, profileId) {
  return `${PREFIX}_cart_${restaurantId}_${profileId}`;
}

export function tableStorageKey(restaurantId, profileId) {
  return `${PREFIX}_table_${restaurantId}_${profileId}`;
}

export function readStoredCart(key) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeStoredCart(key, cart) {
  try {
    if (!cart?.length) {
      sessionStorage.removeItem(key);
    } else {
      sessionStorage.setItem(key, JSON.stringify(cart));
    }
  } catch {
    /* ignore quota / private mode */
  }
}

export function readStoredTable(key) {
  try {
    return sessionStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

export function writeStoredTable(key, tableNumber) {
  try {
    const t = String(tableNumber || '').trim();
    if (!t) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, t);
  } catch {
    /* ignore */
  }
}

export function clearStoredOrderSession(cartKey, tableKey) {
  try {
    sessionStorage.removeItem(cartKey);
    sessionStorage.removeItem(tableKey);
  } catch {
    /* ignore */
  }
}
