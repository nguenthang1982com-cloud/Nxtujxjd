import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiRequest, setAuthToken } from '../lib/api';
import type { BootstrapPayload, LiveDepositFeedItem, LiveOrderFeedItem } from '../types';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface LiveTickerToast {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
}

interface StoreContextValue {
  data: BootstrapPayload | null;
  loading: boolean;
  route: string;
  navigate: (path: string) => void;
  refresh: () => Promise<void>;
  toasts: ToastItem[];
  notify: (type: ToastItem['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;
  liveToast: LiveTickerToast | null;
  liveToastMuted: boolean;
  muteLiveToast: () => void;
  wishlist: string[];
  toggleWishlist: (accountId: string) => void;
  recentlyViewed: string[];
  markViewed: (accountId: string) => void;
  stealthAdminOpen: boolean;
  setStealthAdminOpen: (open: boolean) => void;
  loginSuccess: (token: string) => Promise<void>;
  logout: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function normalizeHashRoute(): string {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || raw === '/') return '/';
  return raw.startsWith('/') ? raw : `/${raw}`;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState<string>(() => normalizeHashRoute());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [liveToast, setLiveToast] = useState<LiveTickerToast | null>(null);
  const [liveToastMuted, setLiveToastMuted] = useState(false);
  const [stealthAdminOpen, setStealthAdminOpen] = useState(false);

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('kronos_wishlist');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('kronos_recent');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const liveToastTimerRef = useRef<number | null>(null);

  const notify = useCallback((type: ToastItem['type'], title: string, description?: string) => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const navigate = useCallback((path: string) => {
    const clean = path.startsWith('/') ? path : `/${path}`;
    if (window.location.hash !== `#${clean}`) {
      window.location.hash = `#${clean}`;
    } else {
      setRoute(clean);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const refresh = useCallback(async () => {
    try {
      const payload = await apiRequest<BootstrapPayload>('/api/bootstrap');
      setData(payload);
    } catch (err) {
      console.error('Bootstrap refresh error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const showTransientLiveToast = useCallback((item: LiveTickerToast) => {
    setLiveToast(item);
    if (liveToastTimerRef.current) window.clearTimeout(liveToastTimerRef.current);
    liveToastTimerRef.current = window.setTimeout(() => {
      setLiveToast(null);
    }, 5200);
  }, []);

  // Hash navigation listener
  useEffect(() => {
    const onHash = () => setRoute(normalizeHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Secret Ctrl + Shift + A shortcut for stealth Admin access (works even in Maintenance)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        if (data?.user?.role === 'admin') {
          navigate('/admin/dashboard');
        } else {
          setStealthAdminOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [data?.user?.role, navigate]);

  // Stealth route guard for #/portal-x-admin and #/admin/*
  useEffect(() => {
    if (loading) return;
    if (route === '/portal-x-admin') {
      if (data?.user?.role === 'admin') {
        navigate('/admin/dashboard');
      } else if (!data?.user) {
        setStealthAdminOpen(true);
      } else {
        // Logged in regular user silently redirected away
        navigate('/');
      }
    } else if (route.startsWith('/admin')) {
      if (data?.user?.role !== 'admin') {
        navigate('/');
      }
    }
  }, [route, loading, data?.user, navigate]);

  // Initial load + SSE realtime subscription
  useEffect(() => {
    refresh();
    const es = new EventSource('/api/events');
    es.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as { type: string; payload?: unknown };
        if (parsed.type === 'sync') {
          refresh();
        } else if (parsed.type === 'live_deposit' && parsed.payload) {
          const item = parsed.payload as LiveDepositFeedItem;
          showTransientLiveToast({
            id: item.id,
            title: `${item.usernameMasked} vừa nạp ${item.methodLabel}`,
            subtitle: 'Đã cộng tiền tự động',
            amount: item.amount,
          });
        } else if (parsed.type === 'live_order' && parsed.payload) {
          const item = parsed.payload as LiveOrderFeedItem;
          showTransientLiveToast({
            id: item.id,
            title: `${item.usernameMasked}`,
            subtitle: item.actionText,
            amount: item.amount,
          });
        }
      } catch {
        // Ignore parse error
      }
    };
    return () => {
      es.close();
      if (liveToastTimerRef.current) window.clearTimeout(liveToastTimerRef.current);
    };
  }, [refresh, showTransientLiveToast]);

  // Periodic gentle live toast rotation on storefront from recent real feeds
  useEffect(() => {
    if (
      liveToastMuted ||
      !data ||
      data.maintenanceOnly ||
      !data.system.showLiveToast ||
      route.startsWith('/admin')
    ) {
      return;
    }
    const orders = data.liveOrders || [];
    if (orders.length === 0) return;
    let idx = 0;
    const timer = window.setInterval(() => {
      const item = orders[idx % orders.length];
      idx += 1;
      showTransientLiveToast({
        id: `${item.id}_${Date.now()}`,
        title: `${item.usernameMasked}`,
        subtitle: item.actionText,
        amount: item.amount,
      });
    }, 18_000);
    return () => window.clearInterval(timer);
  }, [data, liveToastMuted, route, showTransientLiveToast]);

  const toggleWishlist = useCallback((accountId: string) => {
    setWishlist((prev) => {
      const next = prev.includes(accountId) ? prev.filter((id) => id !== accountId) : [accountId, ...prev];
      try {
        localStorage.setItem('kronos_wishlist', JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const markViewed = useCallback((accountId: string) => {
    setRecentlyViewed((prev) => {
      const next = [accountId, ...prev.filter((id) => id !== accountId)].slice(0, 10);
      try {
        localStorage.setItem('kronos_recent', JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const loginSuccess = useCallback(
    async (token: string) => {
      setAuthToken(token);
      await refresh();
    },
    [refresh]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore
    }
    setAuthToken(null);
    await refresh();
    navigate('/');
    notify('info', 'Đã đăng xuất tài khoản');
  }, [navigate, notify, refresh]);

  const muteLiveToast = useCallback(() => {
    setLiveToastMuted(true);
    setLiveToast(null);
  }, []);

  return (
    <StoreContext.Provider
      value={{
        data,
        loading,
        route,
        navigate,
        refresh,
        toasts,
        notify,
        dismissToast,
        liveToast,
        liveToastMuted,
        muteLiveToast,
        wishlist,
        toggleWishlist,
        recentlyViewed,
        markViewed,
        stealthAdminOpen,
        setStealthAdminOpen,
        loginSuccess,
        logout,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
