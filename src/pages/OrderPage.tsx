import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { buildTelHref, formatPrice } from '../lib/formatters';
import { useSeo } from '../lib/seo';
import { OrderRecord } from '../types/restaurant';
import { DishImage } from '../components/DishImage';

export function OrderPage() {
  const {
    siteData,
    navigate,
    cart,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
  } = useSite();
  const { profile, orderingSettings, menuItems } = siteData;

  useSeo({
    title: `Online Ordering — ${profile.restaurantName}`,
    description: `Order takeaway or delivery from ${profile.restaurantName}. Review items, customize preparation, and submit your order request.`,
    path: '/order',
    siteData,
  });

  const [fulfillmentType, setFulfillmentType] = useState<'pickup' | 'delivery'>(
    orderingSettings.supportsPickup ? 'pickup' : 'delivery'
  );
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [consent, setConsent] = useState(false);
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<OrderRecord | null>(null);

  const telHref = buildTelHref(profile.phone);
  const availableItems = menuItems.filter((m) => m.isAvailable);

  const subtotal = cart.reduce((sum, entry) => {
    if (entry.menuItem.price === null) return sum;
    return sum + entry.menuItem.price * entry.quantity;
  }, 0);
  const hasUnpricedItems = cart.some((entry) => entry.menuItem.price === null);
  const taxAmount = Number(((subtotal * (orderingSettings.taxRatePercent || 0)) / 100).toFixed(2));
  const deliveryFee =
    fulfillmentType === 'delivery' ? Number((orderingSettings.deliveryFee || 0).toFixed(2)) : 0;
  const total = Number((subtotal + taxAmount + deliveryFee).toFixed(2));

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (cart.length === 0) {
      setErrorMsg('Please add at least one dish to your order.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fulfillmentType,
          customerName,
          email,
          phone,
          deliveryAddress,
          notes,
          consent,
          website: websiteHoneypot,
          items: cart.map((c) => ({
            menuItemId: c.menuItem.id,
            quantity: c.quantity,
            selectedOption: c.selectedOption,
            notes: c.notes,
          })),
        }),
      });
      const data = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok || !data.order) {
        setErrorMsg(data.error || 'Could not submit your order request.');
      } else {
        setSubmittedOrder(data.order);
        clearCart();
      }
    } catch {
      setErrorMsg('Network error submitting order request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (orderingSettings.mode === 'external_provider') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 pt-10 space-y-6">
        <div className="glass-surface rounded-[32px] p-8 sm:p-12 text-center space-y-5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#161614]">
            Online Ordering
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
            Online food orders are fulfilled through our configured ordering partner
            {orderingSettings.externalProviderName
              ? ` (${orderingSettings.externalProviderName})`
              : ''}
            .
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {orderingSettings.externalOrderingUrl ? (
              <a
                href={orderingSettings.externalOrderingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#161614] text-[#FAF8F5] text-sm font-semibold hover:bg-[#2E2D29]"
              >
                Order Online Now
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#161614] text-[#FAF8F5] text-sm font-semibold"
              >
                Contact Restaurant to Order
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="px-6 py-3 rounded-full bg-white border border-[#161614]/15 text-sm font-semibold text-[#161614]"
            >
              Browse Digital Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (orderingSettings.mode === 'disabled') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 pt-10">
        <div className="glass-surface rounded-[32px] p-8 sm:p-12 text-center space-y-5">
          <h1 className="font-display text-3xl font-bold text-[#161614]">
            Takeaway &amp; Dining Enquiries
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
            Direct online ordering is currently disabled. Please call us or book a table to dine
            with us.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {telHref && (
              <a
                href={telHref}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#161614] text-[#FAF8F5] text-sm font-semibold"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                Call {profile.phone}
              </a>
            )}
            <button
              type="button"
              onClick={() => navigate('/reservations')}
              className="px-6 py-3 rounded-full bg-white border border-[#161614]/15 text-sm font-semibold text-[#161614]"
            >
              Book a Table
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-8 sm:pt-12 space-y-8">
      <div className="glass-surface rounded-[32px] p-8 sm:p-10 space-y-3">
        <p className="text-xs font-medium text-[#57534E]">
          Pickup &amp; Delivery Request · Estimated Prep {orderingSettings.estimatedPrepMinutes} mins
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#161614]">
          Order Online
        </h1>
        <p className="text-sm text-[#57534E] max-w-2xl leading-relaxed">
          {orderingSettings.paymentNotice}
        </p>
      </div>

      {submittedOrder ? (
        <div className="glass-surface rounded-[32px] p-8 sm:p-12 space-y-6 max-w-2xl mx-auto">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-7 h-7 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#57534E] tabular-nums">
                Order Reference {submittedOrder.orderNumber}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#161614]">
                Order Request Received
              </h2>
              <p className="text-sm text-[#57534E]">
                Status: <span className="font-semibold text-[#161614]">Pending Restaurant Confirmation</span>
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white/75 border border-[#161614]/10 p-5 space-y-3 text-sm">
            <p>
              <span className="text-[#57534E]">Fulfillment:</span>{' '}
              <span className="font-semibold capitalize">{submittedOrder.fulfillmentType}</span>
            </p>
            {submittedOrder.deliveryAddress && (
              <p>
                <span className="text-[#57534E]">Delivery Address:</span>{' '}
                <span className="font-medium">{submittedOrder.deliveryAddress}</span>
              </p>
            )}
            <div className="border-t border-[#161614]/10 pt-3 space-y-1.5">
              {submittedOrder.items.map((item, idx) => (
                <div key={`${item.menuItemId}-${idx}`} className="flex justify-between gap-4">
                  <span>
                    {item.quantity} × {item.name}
                  </span>
                  <span className="tabular-nums font-medium">
                    {item.unitPrice !== null
                      ? formatPrice(item.unitPrice * item.quantity, profile.currencySymbol)
                      : '[Price TBD]'}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-[#161614]/10 pt-3 flex justify-between font-bold text-base">
              <span>Estimated Total</span>
              <span className="tabular-nums">
                {formatPrice(submittedOrder.total, profile.currencySymbol)}
                {submittedOrder.hasUnpricedItems ? ' (+ TBD items)' : ''}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setSubmittedOrder(null)}
              className="px-5 py-2.5 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold"
            >
              Start Another Order
            </button>
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="px-5 py-2.5 rounded-full bg-white border border-[#161614]/15 text-xs font-semibold text-[#161614]"
            >
              Return to Menu
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Quick Add Dishes */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#161614]">
              Select Dishes
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {availableItems.map((item) => (
                <div
                  key={item.id}
                  className="glass-card rounded-2xl p-4 flex gap-4 items-center justify-between"
                >
                  <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 bg-[#EAE3D7]">
                    <DishImage
                      src={item.imageUrl}
                      alt={item.name}
                      titleFallback={item.name}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-[#57534E]">{item.category}</p>
                    <h3 className="font-display text-sm font-bold text-[#161614] truncate">
                      {item.name}
                    </h3>
                    <p className="text-xs font-semibold text-[#161614] tabular-nums mt-0.5">
                      {formatPrice(item.price, profile.currencySymbol)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addToCart(item, 1, item.customizationOptions[0])}
                    aria-label={`Add ${item.name}`}
                    className="w-9 h-9 rounded-full bg-[#161614] text-[#FAF8F5] flex items-center justify-center shrink-0 hover:bg-[#2E2D29] transition-colors"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Cart & Checkout Form */}
          <form
            onSubmit={handleSubmitOrder}
            className="lg:col-span-5 glass-surface rounded-[32px] p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#161614]">
                Cart &amp; Details
              </h2>
              <span className="text-xs font-medium text-[#57534E] tabular-nums">
                {cart.reduce((s, c) => s + c.quantity, 0)} items
              </span>
            </div>

            {cart.length === 0 ? (
              <div className="rounded-2xl bg-white/60 p-6 text-center space-y-2">
                <ShoppingBag className="w-6 h-6 mx-auto text-[#57534E]" aria-hidden="true" />
                <p className="text-sm font-medium text-[#161614]">Your cart is empty</p>
                <p className="text-xs text-[#57534E]">Add dishes from the list on the left.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {cart.map((entry) => (
                  <div
                    key={entry.key}
                    className="rounded-2xl bg-white/80 border border-[#161614]/[0.06] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#161614] truncate">
                        {entry.menuItem.name}
                      </p>
                      <p className="text-xs text-[#57534E] tabular-nums">
                        {formatPrice(entry.menuItem.price, profile.currencySymbol)}
                        {entry.selectedOption ? ` · ${entry.selectedOption}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(entry.key, -1)}
                        aria-label={`Decrease ${entry.menuItem.name}`}
                        className="w-7 h-7 rounded-full border border-[#161614]/15 flex items-center justify-center"
                      >
                        <Minus className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold tabular-nums">
                        {entry.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(entry.key, 1)}
                        aria-label={`Increase ${entry.menuItem.name}`}
                        className="w-7 h-7 rounded-full border border-[#161614]/15 flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(entry.key)}
                        aria-label={`Remove ${entry.menuItem.name}`}
                        className="w-7 h-7 rounded-full text-[#57534E] hover:text-red-700 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Totals */}
            <div className="rounded-2xl bg-white/70 border border-[#161614]/[0.06] p-4 space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between text-[#57534E]">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#161614]">
                  {formatPrice(subtotal, profile.currencySymbol)}
                </span>
              </div>
              {orderingSettings.taxRatePercent > 0 && (
                <div className="flex justify-between text-[#57534E]">
                  <span>Estimated Tax ({orderingSettings.taxRatePercent}%)</span>
                  <span className="tabular-nums font-medium text-[#161614]">
                    {formatPrice(taxAmount, profile.currencySymbol)}
                  </span>
                </div>
              )}
              {fulfillmentType === 'delivery' && (
                <div className="flex justify-between text-[#57534E]">
                  <span>Delivery Fee</span>
                  <span className="tabular-nums font-medium text-[#161614]">
                    {formatPrice(deliveryFee, profile.currencySymbol)}
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-[#161614]/10 flex justify-between font-bold text-[#161614]">
                <span>Estimated Total</span>
                <span className="tabular-nums">
                  {formatPrice(total, profile.currencySymbol)}
                  {hasUnpricedItems ? ' (+ TBD)' : ''}
                </span>
              </div>
            </div>

            {/* Pickup or Delivery Toggle */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-white/70 border border-[#161614]/10">
              {orderingSettings.supportsPickup && (
                <button
                  type="button"
                  onClick={() => setFulfillmentType('pickup')}
                  className={`h-10 rounded-xl text-xs font-semibold transition-colors ${
                    fulfillmentType === 'pickup'
                      ? 'bg-[#161614] text-[#FAF8F5]'
                      : 'text-[#57534E] hover:text-[#161614]'
                  }`}
                >
                  Pickup
                </button>
              )}
              {orderingSettings.supportsDelivery && (
                <button
                  type="button"
                  onClick={() => setFulfillmentType('delivery')}
                  className={`h-10 rounded-xl text-xs font-semibold transition-colors ${
                    fulfillmentType === 'delivery'
                      ? 'bg-[#161614] text-[#FAF8F5]'
                      : 'text-[#57534E] hover:text-[#161614]'
                  }`}
                >
                  Delivery
                </button>
              )}
            </div>

            {/* Honeypot */}
            <div className="hidden" aria-hidden="true">
              <label>
                Website
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteHoneypot}
                  onChange={(e) => setWebsiteHoneypot(e.target.value)}
                />
              </label>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#161614]">Full Name *</span>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-11 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#161614]">Email *</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#161614]">Phone *</span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
                  />
                </label>
              </div>
              {fulfillmentType === 'delivery' && (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#161614]">Delivery Address *</span>
                  <input
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Street, apartment/suite, city, postal code"
                    className="w-full h-11 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
                  />
                </label>
              )}
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#161614]">
                  Kitchen / Allergy Notes
                </span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-3.5 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
                />
              </label>

              <label className="flex items-start gap-2.5 text-xs text-[#57534E] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  required
                  className="mt-0.5 rounded border-[#161614]/30"
                />
                <span>
                  I consent to {profile.restaurantName} using my contact details to coordinate this
                  order request.
                </span>
              </label>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-2xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-xs text-red-900"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || cart.length === 0}
              className="w-full h-12 rounded-full bg-[#161614] text-[#FAF8F5] text-sm font-semibold hover:bg-[#2E2D29] disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Submitting Request...' : 'Submit Order Request'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
