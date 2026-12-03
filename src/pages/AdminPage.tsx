import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  LogOut,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { GENERATED_IMAGES } from '../data/defaultStore';
import { formatPrice, formatTime12h } from '../lib/formatters';
import { useSeo } from '../lib/seo';
import {
  ContactEnquiry,
  DietaryLabel,
  MenuItem,
  OrderRecord,
  PublicSiteData,
  ReservationRecord,
} from '../types/restaurant';

type AdminTab = 'bookings' | 'orders' | 'menu' | 'profile' | 'content';

const DIETARY_OPTIONS: DietaryLabel[] = [
  'Vegetarian',
  'Vegan',
  'Gluten-Free',
  'Dairy-Free',
  'Spicy',
];

export function AdminPage() {
  const { siteData, setSiteDataDirect } = useSite();

  useSeo({
    title: `Owner Portal — ${siteData.profile.restaurantName}`,
    description: 'Protected restaurant management console.',
    path: '/admin',
    siteData,
  });

  // Token held strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{ configured: boolean; usingEnv: boolean } | null>(
    null
  );
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('bookings');
  const [draft, setDraft] = useState<PublicSiteData>(siteData);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [enquiries, setEnquiries] = useState<ContactEnquiry[]>([]);

  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((data: { configured: boolean; usingEnv: boolean }) => setAuthStatus(data))
      .catch(() => setAuthStatus({ configured: true, usingEnv: false }));
  }, []);

  const loadDashboard = async (bearerToken: string) => {
    const res = await fetch('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${bearerToken}` },
    });
    if (res.status === 401) {
      setToken(null);
      return;
    }
    if (res.ok) {
      const data = (await res.json()) as {
        publicData: PublicSiteData;
        reservations: ReservationRecord[];
        orders: OrderRecord[];
        enquiries: ContactEnquiry[];
      };
      setDraft(data.publicData);
      setSiteDataDirect(data.publicData);
      setReservations(data.reservations);
      setOrders(data.orders);
      setEnquiries(data.enquiries);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    const endpoint = authStatus?.configured ? '/api/admin/login' : '/api/admin/bootstrap';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
      } else {
        setToken(data.token);
        setPasswordInput('');
        setAuthStatus({ configured: true, usingEnv: Boolean(authStatus?.usingEnv) });
        await loadDashboard(data.token);
      }
    } catch {
      setAuthError('Network error authenticating.');
    } finally {
      setAuthLoading(false);
    }
  };

  const saveSiteData = async () => {
    if (!token) return;
    setSaving(true);
    setSaveFeedback(null);
    try {
      const res = await fetch('/api/admin/site-data', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      const data = (await res.json()) as { publicData?: PublicSiteData; error?: string };
      if (!res.ok || !data.publicData) {
        setSaveFeedback(data.error || 'Failed to save changes.');
      } else {
        setDraft(data.publicData);
        setSiteDataDirect(data.publicData);
        setSaveFeedback('Changes saved and published to the live website.');
      }
    } catch {
      setSaveFeedback('Network error saving changes.');
    } finally {
      setSaving(false);
    }
  };

  const updateReservationStatus = async (
    id: string,
    status: ReservationRecord['status']
  ) => {
    if (!token) return;
    const res = await fetch(`/api/admin/reservations/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = (await res.json()) as { reservation: ReservationRecord };
      setReservations((prev) => prev.map((r) => (r.id === id ? data.reservation : r)));
    }
  };

  const updateOrderStatus = async (id: string, status: OrderRecord['status']) => {
    if (!token) return;
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = (await res.json()) as { order: OrderRecord };
      setOrders((prev) => prev.map((o) => (o.id === id ? data.order : o)));
    }
  };

  const updateEnquiryStatus = async (id: string, status: ContactEnquiry['status']) => {
    if (!token) return;
    const res = await fetch(`/api/admin/enquiries/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = (await res.json()) as { enquiry: ContactEnquiry };
      setEnquiries((prev) => prev.map((enq) => (enq.id === id ? data.enquiry : enq)));
    }
  };

  if (!token) {
    return (
      <div className="max-w-md mx-auto px-4 pt-12 sm:pt-20">
        <form
          onSubmit={handleAuthSubmit}
          className="glass-surface rounded-[32px] p-8 sm:p-10 space-y-6"
        >
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-full bg-[#161614] text-[#FAF8F5] flex items-center justify-center">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#161614]">
              {authStatus && !authStatus.configured
                ? 'Set Up Owner Portal Password'
                : 'Owner Portal Sign In'}
            </h1>
            <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
              {authStatus && !authStatus.configured
                ? 'No ADMIN_PASSCODE environment variable is set yet. Create your initial admin password (min 8 characters) to lock and access management controls.'
                : 'Enter your restaurant owner passcode to manage menus, prices, reservations, and site details.'}
            </p>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#161614]">
              {authStatus && !authStatus.configured ? 'Create Admin Password' : 'Admin Password'}
            </span>
            <input
              type="password"
              required
              minLength={authStatus && !authStatus.configured ? 8 : 1}
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Enter passcode"
              className="w-full h-11 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
            />
          </label>

          {authError && (
            <div
              role="alert"
              className="rounded-2xl bg-red-50 border border-red-200 p-3 flex items-start gap-2 text-xs text-red-900"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="w-full h-11 rounded-full bg-[#161614] text-[#FAF8F5] text-sm font-semibold hover:bg-[#2E2D29] disabled:opacity-50"
          >
            {authLoading
              ? 'Verifying...'
              : authStatus && !authStatus.configured
                ? 'Claim & Open Owner Portal'
                : 'Sign In'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-8 sm:pt-10 space-y-8">
      {/* Top CMS Bar */}
      <div className="glass-surface rounded-[32px] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#57534E]">Protected Management Console</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#161614]">
            {draft.profile.restaurantName} — Owner Portal
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={saveSiteData}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold hover:bg-[#2E2D29] disabled:opacity-50"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Saving...' : 'Publish Site Changes'}
          </button>
          <button
            type="button"
            onClick={() => setToken(null)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#161614]/15 text-xs font-semibold text-[#161614]"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </div>

      {saveFeedback && (
        <div
          role="status"
          className="rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-3.5 flex items-center gap-2.5 text-xs font-medium text-emerald-950"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{saveFeedback}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'bookings', label: `Reservations (${reservations.length})` },
            { id: 'orders', label: `Orders (${orders.length}) & Enquiries (${enquiries.length})` },
            { id: 'menu', label: `Menu (${draft.menuItems.length})` },
            { id: 'profile', label: 'Profile & Hours' },
            { id: 'content', label: 'Reviews, Offers & FAQ' },
          ] as { id: AdminTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === tab.id
                ? 'bg-[#161614] text-[#FAF8F5]'
                : 'bg-white/75 text-[#57534E] border border-[#161614]/10 hover:text-[#161614]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Reservations */}
      {activeTab === 'bookings' && (
        <div className="space-y-6">
          <div className="glass-card rounded-3xl p-6 grid grid-cols-1 sm:grid-cols-4 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#161614]">Booking Mode</span>
              <select
                value={draft.reservationSettings.mode}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    reservationSettings: {
                      ...draft.reservationSettings,
                      mode: e.target.value as PublicSiteData['reservationSettings']['mode'],
                    },
                  })
                }
                className="w-full h-10 px-3 rounded-xl bg-white border border-[#161614]/15 text-xs"
              >
                <option value="custom_enquiry">Reservation Enquiry (Manual Confirm)</option>
                <option value="auto_confirm_capacity">Auto-Confirm Within Slot Capacity</option>
                <option value="external_provider">External Booking Provider Link</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#161614]">Max Covers / Slot</span>
              <input
                type="number"
                min={2}
                max={200}
                value={draft.reservationSettings.maxCoversPerSlot}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    reservationSettings: {
                      ...draft.reservationSettings,
                      maxCoversPerSlot: Number(e.target.value) || 20,
                    },
                  })
                }
                className="w-full h-10 px-3 rounded-xl bg-white border border-[#161614]/15 text-xs tabular-nums"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#161614]">Max Party Size</span>
              <input
                type="number"
                min={1}
                max={40}
                value={draft.reservationSettings.maxGuestsPerBooking}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    reservationSettings: {
                      ...draft.reservationSettings,
                      maxGuestsPerBooking: Number(e.target.value) || 10,
                    },
                  })
                }
                className="w-full h-10 px-3 rounded-xl bg-white border border-[#161614]/15 text-xs tabular-nums"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#161614]">External Booking URL</span>
              <input
                type="url"
                value={draft.reservationSettings.externalBookingUrl}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    reservationSettings: {
                      ...draft.reservationSettings,
                      externalBookingUrl: e.target.value,
                    },
                  })
                }
                placeholder="https://..."
                className="w-full h-10 px-3 rounded-xl bg-white border border-[#161614]/15 text-xs"
              />
            </label>
          </div>

          {reservations.length === 0 ? (
            <div className="glass-card rounded-3xl p-10 text-center text-sm text-[#57534E]">
              No table reservation requests yet.
            </div>
          ) : (
            <div className="space-y-3">
              {reservations.map((resItem) => (
                <div
                  key={resItem.id}
                  className="glass-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[#57534E] tabular-nums">
                      {resItem.referenceCode} · {resItem.date} at {formatTime12h(resItem.time)} ·{' '}
                      {resItem.guests} guests
                    </p>
                    <p className="text-base font-bold text-[#161614]">{resItem.customerName}</p>
                    <p className="text-xs text-[#57534E]">
                      {resItem.email} · {resItem.phone} · {resItem.occasion}
                    </p>
                    {resItem.specialRequests && (
                      <p className="text-xs text-[#161614] pt-1">Note: {resItem.specialRequests}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border border-[#161614]/10 capitalize">
                      {resItem.status.replace('_', ' ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateReservationStatus(resItem.id, 'confirmed')}
                      className="px-3.5 py-1.5 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => updateReservationStatus(resItem.id, 'declined')}
                      className="px-3.5 py-1.5 rounded-full border border-[#161614]/20 text-xs font-semibold"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Orders & Enquiries */}
      {activeTab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#161614]">Order Requests</h2>
            {orders.length === 0 ? (
              <div className="glass-card rounded-3xl p-8 text-sm text-[#57534E]">
                No online order requests yet.
              </div>
            ) : (
              orders.map((order) => (
                <div key={order.id} className="glass-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold tabular-nums">{order.orderNumber}</span>
                    <span className="text-xs font-semibold capitalize">
                      {order.fulfillmentType} · {order.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#161614]">
                    {order.customerName} ({order.phone})
                  </p>
                  <ul className="text-xs text-[#57534E] space-y-1">
                    {order.items.map((it, idx) => (
                      <li key={idx}>
                        {it.quantity} × {it.name}
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center justify-between pt-2 border-t border-[#161614]/10">
                    <span className="text-xs font-bold tabular-nums">
                      Total: {formatPrice(order.total, draft.profile.currencySymbol)}
                    </span>
                    <select
                      value={order.status}
                      onChange={(e) =>
                        updateOrderStatus(order.id, e.target.value as OrderRecord['status'])
                      }
                      className="h-8 px-2.5 rounded-lg bg-white border border-[#161614]/15 text-xs"
                    >
                      <option value="pending_confirmation">Pending</option>
                      <option value="accepted">Accepted</option>
                      <option value="preparing">Preparing</option>
                      <option value="ready">Ready</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#161614]">Contact Enquiries</h2>
            {enquiries.length === 0 ? (
              <div className="glass-card rounded-3xl p-8 text-sm text-[#57534E]">
                No contact messages yet.
              </div>
            ) : (
              enquiries.map((enq) => (
                <div key={enq.id} className="glass-card rounded-2xl p-5 space-y-2">
                  <div className="flex justify-between text-xs text-[#57534E]">
                    <span>{enq.subject}</span>
                    <span className="capitalize font-semibold">{enq.status}</span>
                  </div>
                  <p className="text-sm font-bold text-[#161614]">
                    {enq.name} · {enq.email}
                  </p>
                  <p className="text-xs text-[#57534E] leading-relaxed">{enq.message}</p>
                  <div className="pt-2">
                    <select
                      value={enq.status}
                      onChange={(e) =>
                        updateEnquiryStatus(
                          enq.id,
                          e.target.value as ContactEnquiry['status']
                        )
                      }
                      className="h-8 px-2.5 rounded-lg bg-white border border-[#161614]/15 text-xs"
                    >
                      <option value="new">New</option>
                      <option value="replied">Replied</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Menu Manager */}
      {activeTab === 'menu' && (
        <div className="space-y-6">
          <div className="glass-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-[#161614]">Menu Items &amp; Prices</h2>
              <p className="text-xs text-[#57534E]">
                Leave price empty for &ldquo;[Price TBD]&rdquo;, or enter a verified numeric price.
                Remember to click &ldquo;Publish Site Changes&rdquo; above after editing.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const newDish: MenuItem = {
                  id: `dish-${Date.now()}`,
                  name: 'New Dish',
                  category: draft.categories[0] || 'Main Courses',
                  description: 'Describe ingredients and preparation.',
                  price: null,
                  imageUrl: GENERATED_IMAGES.heroBowl,
                  dietaryLabels: [],
                  allergens: '',
                  isSignature: false,
                  isChefRecommended: false,
                  isAvailable: true,
                  isSeasonal: false,
                  customizationOptions: [],
                };
                setDraft({ ...draft, menuItems: [newDish, ...draft.menuItems] });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Dish
            </button>
          </div>

          <div className="space-y-4">
            {draft.menuItems.map((item, idx) => (
              <div key={item.id} className="glass-card rounded-3xl p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <label className="block space-y-1 md:col-span-2">
                    <span className="text-xs font-semibold">Dish Name</span>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => {
                        const next = [...draft.menuItems];
                        next[idx] = { ...item, name: e.target.value };
                        setDraft({ ...draft, menuItems: next });
                      }}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#161614]/15 text-sm"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-semibold">Category</span>
                    <select
                      value={item.category}
                      onChange={(e) => {
                        const next = [...draft.menuItems];
                        next[idx] = { ...item, category: e.target.value };
                        setDraft({ ...draft, menuItems: next });
                      }}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#161614]/15 text-sm"
                    >
                      {draft.categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-semibold">
                      Price ({draft.profile.currencySymbol})
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={item.price === null ? '' : item.price}
                      placeholder="TBD"
                      onChange={(e) => {
                        const raw = e.target.value;
                        const next = [...draft.menuItems];
                        next[idx] = { ...item, price: raw === '' ? null : Number(raw) };
                        setDraft({ ...draft, menuItems: next });
                      }}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#161614]/15 text-sm tabular-nums"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold">Description</span>
                    <textarea
                      rows={2}
                      value={item.description}
                      onChange={(e) => {
                        const next = [...draft.menuItems];
                        next[idx] = { ...item, description: e.target.value };
                        setDraft({ ...draft, menuItems: next });
                      }}
                      className="w-full p-3 rounded-xl bg-white border border-[#161614]/15 text-xs"
                    />
                  </label>
                  <div className="space-y-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold">Allergens</span>
                      <input
                        type="text"
                        value={item.allergens}
                        onChange={(e) => {
                          const next = [...draft.menuItems];
                          next[idx] = { ...item, allergens: e.target.value };
                          setDraft({ ...draft, menuItems: next });
                        }}
                        className="w-full h-10 px-3 rounded-xl bg-white border border-[#161614]/15 text-xs"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold">Image Path or URL</span>
                      <input
                        type="text"
                        value={item.imageUrl}
                        onChange={(e) => {
                          const next = [...draft.menuItems];
                          next[idx] = { ...item, imageUrl: e.target.value };
                          setDraft({ ...draft, menuItems: next });
                        }}
                        className="w-full h-10 px-3 rounded-xl bg-white border border-[#161614]/15 text-xs"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#161614]/10">
                  <div className="flex flex-wrap gap-3 text-xs">
                    {DIETARY_OPTIONS.map((tag) => (
                      <label key={tag} className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.dietaryLabels.includes(tag)}
                          onChange={(e) => {
                            const nextLabels = e.target.checked
                              ? [...item.dietaryLabels, tag]
                              : item.dietaryLabels.filter((t) => t !== tag);
                            const next = [...draft.menuItems];
                            next[idx] = { ...item, dietaryLabels: nextLabels };
                            setDraft({ ...draft, menuItems: next });
                          }}
                        />
                        {tag}
                      </label>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.isAvailable}
                        onChange={(e) => {
                          const next = [...draft.menuItems];
                          next[idx] = { ...item, isAvailable: e.target.checked };
                          setDraft({ ...draft, menuItems: next });
                        }}
                      />
                      Available
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.isSignature}
                        onChange={(e) => {
                          const next = [...draft.menuItems];
                          next[idx] = { ...item, isSignature: e.target.checked };
                          setDraft({ ...draft, menuItems: next });
                        }}
                      />
                      Signature Dish
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          menuItems: draft.menuItems.filter((m) => m.id !== item.id),
                        })
                      }
                      aria-label={`Delete ${item.name}`}
                      className="text-red-700 hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Profile, Hours & Ordering Settings */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#161614]">
              Business Identity &amp; Contact
            </h2>
            {(
              [
                ['restaurantName', 'Restaurant Name'],
                ['restaurantType', 'Restaurant Type'],
                ['cuisine', 'Cuisine'],
                ['heroHeadline', 'Hero Headline'],
                ['address', 'Street Address'],
                ['city', 'City'],
                ['postalCode', 'Postal Code'],
                ['country', 'Country'],
                ['phone', 'Phone Number'],
                ['whatsappNumber', 'WhatsApp Number (with country code)'],
                ['email', 'Email Address'],
                ['openingHoursSummary', 'Opening Hours Summary'],
                ['averagePriceRange', 'Average Price Range'],
                ['currencySymbol', 'Currency Symbol'],
                ['menuPdfUrl', 'Menu PDF URL (optional)'],
                ['googleReviewsUrl', 'Google Reviews URL (optional)'],
                ['directionsUrl', 'Google Maps Directions URL (optional)'],
                ['instagramUrl', 'Instagram URL'],
                ['facebookUrl', 'Facebook URL'],
                ['privacyJurisdiction', 'Privacy Operating Jurisdiction'],
              ] as [keyof PublicSiteData['profile'], string][]
            ).map(([key, label]) => (
              <label key={key} className="block space-y-1">
                <span className="text-xs font-semibold text-[#161614]">{label}</span>
                <input
                  type="text"
                  value={String(draft.profile[key] ?? '')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: { ...draft.profile, [key]: e.target.value },
                    })
                  }
                  className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#161614]/15 text-xs"
                />
              </label>
            ))}

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#161614]">Hero Introduction</span>
              <textarea
                rows={3}
                value={draft.profile.heroIntro}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    profile: { ...draft.profile, heroIntro: e.target.value },
                  })
                }
                className="w-full p-3 rounded-xl bg-white border border-[#161614]/15 text-xs"
              />
            </label>
          </div>

          <div className="space-y-6">
            <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#161614]">
                  Daily Opening Hours
                </h2>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.profile.openingHoursVerified}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: { ...draft.profile, openingHoursVerified: e.target.checked },
                      })
                    }
                  />
                  Mark Hours Verified for SEO
                </label>
              </div>
              <div className="space-y-2.5">
                {draft.reservationSettings.openingHours.map((dayRow, idx) => (
                  <div
                    key={dayRow.day}
                    className="grid grid-cols-12 gap-2 items-center text-xs bg-white/80 p-2.5 rounded-xl"
                  >
                    <span className="col-span-3 font-semibold">{dayRow.label}</span>
                    <label className="col-span-3 inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={dayRow.isOpen}
                        onChange={(e) => {
                          const next = [...draft.reservationSettings.openingHours];
                          next[idx] = { ...dayRow, isOpen: e.target.checked };
                          setDraft({
                            ...draft,
                            reservationSettings: {
                              ...draft.reservationSettings,
                              openingHours: next,
                            },
                          });
                        }}
                      />
                      Open
                    </label>
                    <input
                      type="time"
                      disabled={!dayRow.isOpen}
                      value={dayRow.openTime}
                      onChange={(e) => {
                        const next = [...draft.reservationSettings.openingHours];
                        next[idx] = { ...dayRow, openTime: e.target.value };
                        setDraft({
                          ...draft,
                          reservationSettings: {
                            ...draft.reservationSettings,
                            openingHours: next,
                          },
                        });
                      }}
                      className="col-span-3 h-8 px-2 rounded-lg border border-[#161614]/15"
                    />
                    <input
                      type="time"
                      disabled={!dayRow.isOpen}
                      value={dayRow.closeTime}
                      onChange={(e) => {
                        const next = [...draft.reservationSettings.openingHours];
                        next[idx] = { ...dayRow, closeTime: e.target.value };
                        setDraft({
                          ...draft,
                          reservationSettings: {
                            ...draft.reservationSettings,
                            openingHours: next,
                          },
                        });
                      }}
                      className="col-span-3 h-8 px-2 rounded-lg border border-[#161614]/15"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#161614]">
                Online Ordering Settings
              </h2>
              <label className="block space-y-1">
                <span className="text-xs font-semibold">Ordering Mode</span>
                <select
                  value={draft.orderingSettings.mode}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      orderingSettings: {
                        ...draft.orderingSettings,
                        mode: e.target.value as PublicSiteData['orderingSettings']['mode'],
                      },
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-white border border-[#161614]/15 text-xs"
                >
                  <option value="request">Direct Order Requests (No Card Stored)</option>
                  <option value="external_provider">External Provider Link</option>
                  <option value="disabled">Disabled</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold">Tax %</span>
                  <input
                    type="number"
                    step="0.1"
                    value={draft.orderingSettings.taxRatePercent}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        orderingSettings: {
                          ...draft.orderingSettings,
                          taxRatePercent: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#161614]/15 text-xs tabular-nums"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold">Delivery Fee</span>
                  <input
                    type="number"
                    step="0.5"
                    value={draft.orderingSettings.deliveryFee}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        orderingSettings: {
                          ...draft.orderingSettings,
                          deliveryFee: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#161614]/15 text-xs tabular-nums"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Reviews, Offers, FAQ */}
      {activeTab === 'content' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#161614]">
                Verified Guest Reviews
              </h2>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    reviews: [
                      ...draft.reviews,
                      {
                        id: `rev-${Date.now()}`,
                        authorName: 'Guest Name',
                        rating: 5,
                        source: 'Google Reviews',
                        dateText: new Date().toISOString().slice(0, 7),
                        comment: 'Verified guest comment.',
                      },
                    ],
                  })
                }
                className="px-3 py-1.5 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold"
              >
                Add Verified Review
              </button>
            </div>
            {draft.reviews.length === 0 ? (
              <p className="text-xs text-[#57534E]">
                No verified reviews added yet. Only publish genuine customer reviews.
              </p>
            ) : (
              draft.reviews.map((rev, idx) => (
                <div key={rev.id} className="p-4 rounded-2xl bg-white/80 space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={rev.authorName}
                      onChange={(e) => {
                        const next = [...draft.reviews];
                        next[idx] = { ...rev, authorName: e.target.value };
                        setDraft({ ...draft, reviews: next });
                      }}
                      className="h-9 px-2.5 rounded-lg border border-[#161614]/15"
                    />
                    <input
                      type="text"
                      value={rev.source}
                      onChange={(e) => {
                        const next = [...draft.reviews];
                        next[idx] = { ...rev, source: e.target.value };
                        setDraft({ ...draft, reviews: next });
                      }}
                      className="h-9 px-2.5 rounded-lg border border-[#161614]/15"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={rev.comment}
                    onChange={(e) => {
                      const next = [...draft.reviews];
                      next[idx] = { ...rev, comment: e.target.value };
                      setDraft({ ...draft, reviews: next });
                    }}
                    className="w-full p-2.5 rounded-lg border border-[#161614]/15"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        reviews: draft.reviews.filter((r) => r.id !== rev.id),
                      })
                    }
                    className="text-red-700 hover:underline"
                  >
                    Delete Review
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="glass-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#161614]">
                Active Seasonal Offers
              </h2>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    offers: [
                      ...draft.offers,
                      {
                        id: `offer-${Date.now()}`,
                        title: 'Seasonal Tasting Menu',
                        subtitle: 'Limited Time',
                        description: 'Details of this active seasonal offering.',
                        validUntil: 'Ongoing',
                        ctaLabel: 'Book a Table',
                        ctaHref: '/reservations',
                      },
                    ],
                  })
                }
                className="px-3 py-1.5 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold"
              >
                Add Offer
              </button>
            </div>
            {draft.offers.length === 0 ? (
              <p className="text-xs text-[#57534E]">No active offers published.</p>
            ) : (
              draft.offers.map((offer, idx) => (
                <div key={offer.id} className="p-4 rounded-2xl bg-white/80 space-y-2 text-xs">
                  <input
                    type="text"
                    value={offer.title}
                    onChange={(e) => {
                      const next = [...draft.offers];
                      next[idx] = { ...offer, title: e.target.value };
                      setDraft({ ...draft, offers: next });
                    }}
                    className="w-full h-9 px-2.5 rounded-lg border border-[#161614]/15"
                  />
                  <textarea
                    rows={2}
                    value={offer.description}
                    onChange={(e) => {
                      const next = [...draft.offers];
                      next[idx] = { ...offer, description: e.target.value };
                      setDraft({ ...draft, offers: next });
                    }}
                    className="w-full p-2.5 rounded-lg border border-[#161614]/15"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        offers: draft.offers.filter((o) => o.id !== offer.id),
                      })
                    }
                    className="text-red-700 hover:underline"
                  >
                    Delete Offer
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
