import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_PUBLIC_SITE_DATA } from '../data/defaultStore';
import { MenuItem, PublicSiteData } from '../types/restaurant';

export interface CartItem {
  key: string;
  menuItem: MenuItem;
  quantity: number;
  selectedOption?: string;
  notes?: string;
}

export interface BookingPrefill {
  date?: string;
  guests?: number;
  time?: string;
}

interface SiteContextValue {
  siteData: PublicSiteData;
  loading: boolean;
  refreshSiteData: () => Promise<void>;
  setSiteDataDirect: (next: PublicSiteData) => void;
  currentPath: string;
  navigate: (path: string) => void;
  cart: CartItem[];
  cartCount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: MenuItem, quantity?: number, selectedOption?: string, notes?: string) => void;
  updateCartQuantity: (key: string, delta: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  bookingPrefill: BookingPrefill;
  setBookingPrefill: (prefill: BookingPrefill) => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

function normalizePathname(raw: string): string {
  const withoutHash = raw.split('#')[0] || '/';
  const [pathname] = withoutHash.split('?');
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '');
}

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [siteData, setSiteData] = useState<PublicSiteData>(DEFAULT_PUBLIC_SITE_DATA);
  const [loading, setLoading] = useState<boolean>(true);
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePathname(window.location.pathname)
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefill>({});

  const refreshSiteData = useCallback(async () => {
    try {
      const res = await fetch('/api/public/site-data');
      if (res.ok) {
        const data = (await res.json()) as PublicSiteData;
        setSiteData(data);
      }
    } catch {
      // Keep existing or default state if offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSiteData();
  }, [refreshSiteData]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((target: string) => {
    const nextPath = normalizePathname(target);
    if (window.location.pathname + window.location.search !== target) {
      window.history.pushState({}, '', target);
    }
    setCurrentPath(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const addToCart = useCallback(
    (menuItem: MenuItem, quantity = 1, selectedOption?: string, notes?: string) => {
      const optionKey = selectedOption || '';
      const noteKey = (notes || '').trim();
      const key = `${menuItem.id}::${optionKey}::${noteKey}`;
      setCart((prev) => {
        const existing = prev.find((c) => c.key === key);
        if (existing) {
          return prev.map((c) =>
            c.key === key ? { ...c, quantity: Math.min(25, c.quantity + quantity) } : c
          );
        }
        return [...prev, { key, menuItem, quantity, selectedOption, notes: noteKey || undefined }];
      });
      setCartOpen(true);
    },
    []
  );

  const updateCartQuantity = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <SiteContext.Provider
      value={{
        siteData,
        loading,
        refreshSiteData,
        setSiteDataDirect: setSiteData,
        currentPath,
        navigate,
        cart,
        cartCount,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        bookingPrefill,
        setBookingPrefill,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) {
    throw new Error('useSite must be used inside SiteProvider');
  }
  return ctx;
}
