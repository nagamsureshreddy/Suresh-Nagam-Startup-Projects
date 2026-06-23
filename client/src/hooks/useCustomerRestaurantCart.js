import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { formatApiError } from '../utils/formatApiError.js';
import { mergeCartLine } from '../utils/menuCart.js';

/**
 * Cart for a signed-in customer at one restaurant.
 * Stored in MongoDB (customer_cart_table) linked to tbl_users via customerProfileId.
 * Also persists visitor info (name, email, phone, adults, kids) from the add-to-cart modal.
 */
export function useCustomerRestaurantCart({
  restaurantId,
  profileId,
  isCustomer,
  tableNumber,
  setTableNumber
}) {
  const [cart, setCart] = useState([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [cartError, setCartError] = useState('');
  const [visitorInfo, setVisitorInfo] = useState(null);
  const loadedKeyRef = useRef('');
  const localDirtyRef = useRef(false);
  const saveTimerRef = useRef(null);
  const cartRef = useRef([]);
  const visitorRef = useRef(null);

  const canUseCart = Boolean(restaurantId && profileId && isCustomer);

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  useEffect(() => {
    visitorRef.current = visitorInfo;
  }, [visitorInfo]);

  const persistCart = useCallback(
    async (items, table, visitor) => {
      if (!canUseCart) return;
      try {
        const body = {
          tableNumber: table ?? tableNumber,
          items
        };
        const v = visitor ?? visitorRef.current;
        if (v) {
          body.visitorName = v.visitorName || '';
          body.visitorEmail = v.visitorEmail || '';
          body.visitorPhone = v.visitorPhone || '';
          body.adultsCount = v.adultsCount ?? 0;
          body.kidsCount = v.kidsCount ?? 0;
        }
        const res = await axios.put(`/api/cart/restaurant/${encodeURIComponent(restaurantId)}`, body);
        const remote = res.data?.cart;
        if (remote && Array.isArray(remote.items) && !localDirtyRef.current) {
          setCart(remote.items);
        }
        setCartError('');
      } catch (err) {
        setCartError(formatApiError(err));
      }
    },
    [canUseCart, restaurantId, tableNumber]
  );

  const schedulePersist = useCallback(
    (items, table, visitor) => {
      if (!canUseCart) return;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        persistCart(items, table, visitor);
      }, 250);
    },
    [canUseCart, persistCart]
  );

  const clearRemoteCart = useCallback(async () => {
    if (!canUseCart) return;
    try {
      await axios.delete(`/api/cart/restaurant/${encodeURIComponent(restaurantId)}`);
    } catch {
      /* non-fatal */
    }
    localDirtyRef.current = false;
    setCart([]);
    setVisitorInfo(null);
    setCartError('');
  }, [canUseCart, restaurantId]);

  const addLine = useCallback(
    (line) => {
      const { visitorInfo: lineVisitor, _skip, ...cartLine } = line;
      let newVisitor = visitorRef.current;
      if (lineVisitor) {
        newVisitor = lineVisitor;
        setVisitorInfo(lineVisitor);
        visitorRef.current = lineVisitor;
      }
      if (_skip) {
        // Visitor-only save: persist current cart with new visitor info, no new item
        schedulePersist(cartRef.current, tableNumber, newVisitor);
        return;
      }
      localDirtyRef.current = true;
      const next = mergeCartLine(cartRef.current, cartLine);
      setCart(next);
      schedulePersist(next, tableNumber, newVisitor);
    },
    [schedulePersist, tableNumber]
  );

  const removeLine = useCallback(
    (cartKey) => {
      localDirtyRef.current = true;
      const next = cartRef.current.filter((l) => l.cartKey !== cartKey);
      setCart(next);
      schedulePersist(next, tableNumber);
    },
    [schedulePersist, tableNumber]
  );

  const updateQuantity = useCallback(
    (cartKey, rawQty) => {
      const qty = Math.max(1, Math.min(99, Math.floor(Number(rawQty)) || 1));
      localDirtyRef.current = true;
      const next = cartRef.current.map((l) =>
        l.cartKey === cartKey ? { ...l, quantity: qty } : l
      );
      setCart(next);
      schedulePersist(next, tableNumber);
    },
    [schedulePersist, tableNumber]
  );

  const persistTableNumber = useCallback(
    (table) => {
      if (!canUseCart || !cartHydrated) return;
      schedulePersist(cartRef.current, table);
    },
    [canUseCart, cartHydrated, schedulePersist]
  );

  const resetLocalCart = useCallback(() => {
    localDirtyRef.current = false;
    setCart([]);
    setVisitorInfo(null);
  }, []);

  // Load cart once per customer + restaurant
  useEffect(() => {
    if (!canUseCart) {
      setCartHydrated(false);
      loadedKeyRef.current = '';
      localDirtyRef.current = false;
      setCart([]);
      setVisitorInfo(null);
      return undefined;
    }

    const loadKey = `${restaurantId}:${profileId}`;
    if (loadedKeyRef.current === loadKey) return undefined;

    let cancelled = false;
    setCartHydrated(false);

    (async () => {
      try {
        setCartError('');
        const res = await axios.get(`/api/cart/restaurant/${encodeURIComponent(restaurantId)}`);
        if (cancelled) return;
        const remote = res.data?.cart || {};
        if (!localDirtyRef.current) {
          setCart(Array.isArray(remote.items) ? remote.items : []);
          if (remote.tableNumber) setTableNumber(remote.tableNumber);
          if (remote.visitorName || remote.visitorEmail || remote.visitorPhone) {
            setVisitorInfo({
              visitorName: remote.visitorName || '',
              visitorEmail: remote.visitorEmail || '',
              visitorPhone: remote.visitorPhone || '',
              adultsCount: remote.adultsCount ?? 0,
              kidsCount: remote.kidsCount ?? 0
            });
          }
        }
        loadedKeyRef.current = loadKey;
        setCartHydrated(true);
      } catch (err) {
        if (!cancelled) {
          setCartError(formatApiError(err));
          if (!localDirtyRef.current) setCart([]);
          loadedKeyRef.current = loadKey;
          setCartHydrated(true);
        }
      }
    })();

    return () => { cancelled = true; };
  }, [canUseCart, restaurantId, profileId, setTableNumber]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  return {
    cart,
    cartHydrated,
    cartError,
    canUseCart,
    visitorInfo,
    addLine,
    removeLine,
    updateQuantity,
    persistTableNumber,
    clearRemoteCart,
    resetLocalCart
  };
}
