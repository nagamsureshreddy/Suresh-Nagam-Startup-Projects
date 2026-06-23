import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';

const STORAGE_KEY = (restaurantId) => `guestSession_${restaurantId}`;

function loadStoredSession(restaurantId) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY(restaurantId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.sessionToken || !parsed?.expiry) return null;
    if (Date.now() > parsed.expiry) {
      localStorage.removeItem(STORAGE_KEY(restaurantId));
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveSession(restaurantId, sessionToken, visitorInfo) {
  const expiry = Date.now() + 24 * 60 * 60 * 1000;
  localStorage.setItem(
    STORAGE_KEY(restaurantId),
    JSON.stringify({ sessionToken, expiry, visitorInfo })
  );
}

function clearSession(restaurantId) {
  localStorage.removeItem(STORAGE_KEY(restaurantId));
}

/**
 * Manages a verified guest session (OTP email flow) for a single restaurant.
 * Persists cart to the backend via /api/guest/cart.
 */
export function useGuestSession({ restaurantId, enabled }) {
  const [sessionToken, setSessionToken] = useState(() =>
    restaurantId ? loadStoredSession(restaurantId)?.sessionToken || '' : ''
  );
  const [visitorInfo, setVisitorInfo] = useState(() =>
    restaurantId ? loadStoredSession(restaurantId)?.visitorInfo || null : null
  );
  const [cart, setCart] = useState([]);
  const [tableNumber, setTableNumber] = useState('');
  const [cartError, setCartError] = useState('');
  const [cartHydrated, setCartHydrated] = useState(false);

  const sessionTokenRef = useRef(sessionToken);
  const cartRef = useRef(cart);
  const saveTimerRef = useRef(null);
  const localDirtyRef = useRef(false);

  useEffect(() => { sessionTokenRef.current = sessionToken; }, [sessionToken]);
  useEffect(() => { cartRef.current = cart; }, [cart]);

  const isVerified = Boolean(sessionToken);

  // Load cart from server when session is available
  useEffect(() => {
    if (!enabled || !restaurantId || !sessionToken) {
      setCartHydrated(false);
      return undefined;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await axios.get('/api/guest/session', {
          headers: { 'x-guest-token': sessionToken }
        });
        if (cancelled) return;
        const s = res.data?.session || {};
        if (!localDirtyRef.current) {
          setCart(Array.isArray(s.cart) ? s.cart : []);
          if (s.tableNumber) setTableNumber(s.tableNumber);
        }
        setCartHydrated(true);
      } catch (err) {
        if (!cancelled) {
          if (err.response?.status === 401) {
            // Session expired — clear it
            clearSession(restaurantId);
            setSessionToken('');
            setVisitorInfo(null);
          }
          setCartHydrated(true);
        }
      }
    })();

    return () => { cancelled = true; };
  }, [enabled, restaurantId, sessionToken]);

  const persistCart = useCallback(
    async (items, table) => {
      const token = sessionTokenRef.current;
      if (!token) return;
      try {
        await axios.put(
          '/api/guest/cart',
          { tableNumber: table, items },
          { headers: { 'x-guest-token': token } }
        );
        setCartError('');
      } catch (err) {
        setCartError(err.response?.data?.message || 'Cart save failed.');
      }
    },
    []
  );

  const schedulePersist = useCallback(
    (items, table) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => persistCart(items, table), 300);
    },
    [persistCart]
  );

  const addLine = useCallback(
    (line) => {
      localDirtyRef.current = true;
      const { visitorInfo: _vi, _skip, ...cartLine } = line;
      if (_skip) {
        schedulePersist(cartRef.current, tableNumber);
        return;
      }

      setCart((prev) => {
        const existIdx = prev.findIndex(
          (l) => l.menuItemId === cartLine.menuItemId && l.spiceLevel === cartLine.spiceLevel
        );
        let next;
        if (existIdx >= 0) {
          next = prev.map((l, i) =>
            i === existIdx ? { ...l, quantity: l.quantity + cartLine.quantity } : l
          );
        } else {
          const cartKey = `${cartLine.menuItemId}_${cartLine.spiceLevel}_${Date.now()}`;
          next = [...prev, { ...cartLine, cartKey }];
        }
        cartRef.current = next;
        schedulePersist(next, tableNumber);
        return next;
      });
    },
    [schedulePersist, tableNumber]
  );

  const removeLine = useCallback(
    (cartKey) => {
      localDirtyRef.current = true;
      setCart((prev) => {
        const next = prev.filter((l) => l.cartKey !== cartKey);
        cartRef.current = next;
        schedulePersist(next, tableNumber);
        return next;
      });
    },
    [schedulePersist, tableNumber]
  );

  const updateQuantity = useCallback(
    (cartKey, rawQty) => {
      const qty = Math.max(1, Math.min(99, Math.floor(Number(rawQty)) || 1));
      localDirtyRef.current = true;
      setCart((prev) => {
        const next = prev.map((l) => (l.cartKey === cartKey ? { ...l, quantity: qty } : l));
        cartRef.current = next;
        schedulePersist(next, tableNumber);
        return next;
      });
    },
    [schedulePersist, tableNumber]
  );

  const updateTableNumber = useCallback(
    (table) => {
      setTableNumber(table);
      if (sessionTokenRef.current) schedulePersist(cartRef.current, table);
    },
    [schedulePersist]
  );

  const onVerified = useCallback(
    ({ sessionToken: token, visitorName, visitorEmail, visitorPhone, adultsCount, kidsCount }) => {
      const info = { visitorName, visitorEmail, visitorPhone, adultsCount, kidsCount };
      setSessionToken(token);
      setVisitorInfo(info);
      sessionTokenRef.current = token;
      saveSession(restaurantId, token, info);
    },
    [restaurantId]
  );

  const clearCart = useCallback(async () => {
    const token = sessionTokenRef.current;
    if (token) {
      try {
        await axios.delete('/api/guest/cart', { headers: { 'x-guest-token': token } });
      } catch { /* non-fatal */ }
    }
    localDirtyRef.current = false;
    setCart([]);
    setTableNumber('');
  }, []);

  const logout = useCallback(() => {
    clearSession(restaurantId);
    setSessionToken('');
    setVisitorInfo(null);
    setCart([]);
    setTableNumber('');
    localDirtyRef.current = false;
  }, [restaurantId]);

  useEffect(() => () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); }, []);

  return {
    isVerified,
    sessionToken,
    visitorInfo,
    cart,
    cartHydrated,
    cartError,
    tableNumber,
    setTableNumber: updateTableNumber,
    addLine,
    removeLine,
    updateQuantity,
    clearCart,
    onVerified,
    logout
  };
}
