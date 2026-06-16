import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { formatApiError } from '../utils/formatApiError.js';
import { spiceLabel, formatOrderMoney } from '../utils/ownerOrderFormat.js';

const OwnerOrderAlertsContext = createContext(null);

function showBrowserNotification(order) {
  if (!order || typeof Notification === 'undefined') return;
  if (Notification.permission !== 'granted') return;
  const lines = (order.items || [])
    .map((line) => `${line.quantity}× ${line.name} (${spiceLabel(line.spiceLevel)}) ${formatOrderMoney(line.lineTotal)}`)
    .join('\n');
  try {
    // eslint-disable-next-line no-new
    new Notification(`New order ${order.orderNumber} · Table ${order.tableNumber}`, {
      body: `${order.restaurantName}\n${lines}\nSubtotal: ${formatOrderMoney(order.subtotalAmount ?? order.totalAmount)}${
        order.taxAmount > 0
          ? `\nTax (${order.taxRatePercent}%): ${formatOrderMoney(order.taxAmount)}`
          : ''
      }\nTotal: ${formatOrderMoney(order.totalAmount)}`,
      tag: order.orderId
    });
  } catch {
    /* ignore */
  }
}

export function OwnerOrderAlertsProvider({ children }) {
  const { token, profile } = useAuth();
  const isOwner = profile?.role === 'owner';
  const [incomingOrders, setIncomingOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pings, setPings] = useState([]);
  const socketRef = useRef(null);
  const seenIdsRef = useRef(new Set());

  const upsertOrder = useCallback((order) => {
    if (!order?.orderId) return;
    setIncomingOrders((prev) => {
      const idx = prev.findIndex((o) => o.orderId === order.orderId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = order;
        return next;
      }
      return [order, ...prev];
    });
  }, []);

  const pushPing = useCallback((order) => {
    if (!order?.orderId || seenIdsRef.current.has(order.orderId)) return;
    seenIdsRef.current.add(order.orderId);
    setPings((prev) => [order, ...prev].slice(0, 5));
    showBrowserNotification(order);
  }, []);

  const loadIncoming = useCallback(async () => {
    if (!isOwner || !token) {
      setIncomingOrders([]);
      return;
    }
    try {
      setLoading(true);
      setError('');
      const res = await axios.get('/api/orders/incoming');
      const orders = res.data?.orders || [];
      setIncomingOrders(orders);
      orders.forEach((o) => seenIdsRef.current.add(o.orderId));
    } catch (err) {
      setError(formatApiError(err));
      setIncomingOrders([]);
    } finally {
      setLoading(false);
    }
  }, [isOwner, token]);

  const dismissPing = useCallback((orderId) => {
    setPings((prev) => prev.filter((o) => o.orderId !== orderId));
  }, []);

  const dismissAllPings = useCallback(() => {
    setPings([]);
  }, []);

  useEffect(() => {
    if (!isOwner || !token) {
      setIncomingOrders([]);
      setPings([]);
      seenIdsRef.current = new Set();
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return undefined;
    }

    loadIncoming();

    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }

    const socketUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, '') || undefined;

    const socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true
    });
    socketRef.current = socket;

    socket.on('new-order', (order) => {
      upsertOrder(order);
      pushPing(order);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isOwner, token, loadIncoming, upsertOrder, pushPing]);

  const value = useMemo(
    () => ({
      incomingOrders,
      loading,
      error,
      pings,
      loadIncoming,
      dismissPing,
      dismissAllPings,
      isOwner
    }),
    [incomingOrders, loading, error, pings, loadIncoming, dismissPing, dismissAllPings, isOwner]
  );

  return <OwnerOrderAlertsContext.Provider value={value}>{children}</OwnerOrderAlertsContext.Provider>;
}

export function useOwnerOrderAlerts() {
  const ctx = useContext(OwnerOrderAlertsContext);
  if (!ctx) {
    throw new Error('useOwnerOrderAlerts must be used within OwnerOrderAlertsProvider');
  }
  return ctx;
}
