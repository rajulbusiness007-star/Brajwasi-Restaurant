import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  MapPin,
  Menu as MenuIcon,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import {
  buildDirectionsHref,
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
  formatPrice,
  isPlaceholderValue,
} from '../lib/formatters';
import { DishImage } from './DishImage';

const DESKTOP_NAV = [
  { label: 'Home', path: '/' },
  { label: 'Menu', path: '/menu' },
  { label: 'About', path: '/about' },
  { label: 'Gallery', path: '/gallery' },
  { label: 'Contact', path: '/contact' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    siteData,
    currentPath,
    navigate,
    cart,
    cartCount,
    cartOpen,
    setCartOpen,
    updateCartQuantity,
    removeFromCart,
  } = useSite();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cookieChoice, setCookieChoice] = useState<'accepted' | 'essential' | null>(null);

  const { profile, orderingSettings } = siteData;
  const telHref = buildTelHref(profile.phone);
  const mailHref = buildMailtoHref(profile.email);
  const waHref = buildWhatsAppHref(profile.whatsappNumber);
  const directionsHref = buildDirectionsHref(profile);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [currentPath]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setCartOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCartOpen]);

  const handleLinkClick = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  const subtotal = cart.reduce((sum, entry) => {
    if (entry.menuItem.price === null) return sum;
    return sum + entry.menuItem.price * entry.quantity;
  }, 0);
  const hasUnpriced = cart.some((entry) => entry.menuItem.price === null);

  return (
    <div className="min-h-screen culinary-canvas text-[#161614] flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#161614] focus:text-[#FAF8F5] focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#161614]/[0.06] bg-[#F8F5F0]/80 backdrop-blur-xl">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#161614] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#161614] rounded-sm"
          >
            {profile.restaurantName}
          </a>

          {/* Zone 2: 5 concise single-line text links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
          >
            {DESKTOP_NAV.map((item) => {
              const active = currentPath === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#161614] rounded-sm ${
                    active
                      ? 'text-[#161614] font-semibold after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-[1.5px] after:bg-[#161614]'
                      : 'hover:text-[#161614]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA on desktop + mobile drawer button */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/reservations"
              onClick={(e) => handleLinkClick(e, '/reservations')}
              className="hidden md:inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold tracking-wide hover:bg-[#2E2D29] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161614]"
            >
              Book a Table
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/75 border border-[#161614]/10 text-[#161614] hover:bg-white transition-colors"
            >
              <MenuIcon className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1 pb-20 md:pb-0">
        {children}
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-[#161614]/[0.08] bg-white/55 backdrop-blur-xl">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            <div className="space-y-4">
              <div className="font-display text-xl font-bold tracking-tight text-[#161614]">
                {profile.restaurantName}
              </div>
              <p className="text-sm text-[#57534E] leading-relaxed">
                {profile.restaurantType} · {profile.cuisine}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                {telHref && (
                  <a
                    href={telHref}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#161614] underline underline-offset-4 hover:text-[#57534E]"
                  >
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    Call
                  </a>
                )}
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#161614] underline underline-offset-4 hover:text-[#57534E]"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    WhatsApp
                  </a>
                )}
                {profile.instagramUrl && (
                  <a
                    href={profile.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-[#161614] underline underline-offset-4 hover:text-[#57534E]"
                  >
                    Instagram
                  </a>
                )}
                {profile.facebookUrl && (
                  <a
                    href={profile.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-[#161614] underline underline-offset-4 hover:text-[#57534E]"
                  >
                    Facebook
                  </a>
                )}
              </div>
            </div>

            <div>
              <h2 className="font-display text-sm font-semibold text-[#161614] mb-4">
                Navigation
              </h2>
              <ul className="space-y-2.5 text-sm text-[#57534E]">
                {[
                  { label: 'Home', path: '/' },
                  { label: 'Digital Menu', path: '/menu' },
                  { label: 'Reservations', path: '/reservations' },
                  { label: 'Online Ordering', path: '/order' },
                  { label: 'About Us', path: '/about' },
                  { label: 'Photo Gallery', path: '/gallery' },
                ].map((link) => (
                  <li key={link.path}>
                    <a
                      href={link.path}
                      onClick={(e) => handleLinkClick(e, link.path)}
                      className="hover:text-[#161614] transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-display text-sm font-semibold text-[#161614] mb-4">
                Guest Support
              </h2>
              <ul className="space-y-2.5 text-sm text-[#57534E]">
                <li>
                  <a
                    href="/contact"
                    onClick={(e) => handleLinkClick(e, '/contact')}
                    className="hover:text-[#161614] transition-colors"
                  >
                    Contact &amp; Directions
                  </a>
                </li>
                <li>
                  <a
                    href="/faq"
                    onClick={(e) => handleLinkClick(e, '/faq')}
                    className="hover:text-[#161614] transition-colors"
                  >
                    Frequently Asked Questions
                  </a>
                </li>
                <li>
                  <a
                    href="/privacy"
                    onClick={(e) => handleLinkClick(e, '/privacy')}
                    className="hover:text-[#161614] transition-colors"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="/terms"
                    onClick={(e) => handleLinkClick(e, '/terms')}
                    className="hover:text-[#161614] transition-colors"
                  >
                    Terms &amp; Conditions
                  </a>
                </li>
                <li>
                  <a
                    href="/admin"
                    onClick={(e) => handleLinkClick(e, '/admin')}
                    className="hover:text-[#161614] transition-colors font-medium"
                  >
                    Owner Portal
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3 text-sm text-[#57534E]">
              <h2 className="font-display text-sm font-semibold text-[#161614] mb-4">
                Visit &amp; Hours
              </h2>
              <p className="leading-relaxed">
                {[profile.address, profile.city, profile.postalCode, profile.country]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              <p>
                Phone:{' '}
                {telHref ? (
                  <a href={telHref} className="text-[#161614] hover:underline">
                    {profile.phone}
                  </a>
                ) : (
                  <span>{profile.phone}</span>
                )}
              </p>
              <p>
                Email:{' '}
                {mailHref ? (
                  <a href={mailHref} className="text-[#161614] hover:underline">
                    {profile.email}
                  </a>
                ) : (
                  <span>{profile.email}</span>
                )}
              </p>
              <p className="tabular-nums">{profile.openingHoursSummary}</p>
              {directionsHref && (
                <a
                  href={directionsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#161614] underline underline-offset-4 pt-1"
                >
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  Get Directions
                </a>
              )}
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-[#161614]/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#57534E]">
            <p>
              &copy; {new Date().getFullYear()} {profile.restaurantName}. All rights reserved.
            </p>
            <p>
              {isPlaceholderValue(profile.restaurantName)
                ? 'Configure restaurant details, menu items, and hours in the Owner Portal.'
                : `${profile.restaurantName} · ${profile.cuisine}`}
            </p>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Conversion Bar (52px high — respects 15% viewport height cap) */}
      {currentPath !== '/admin' && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 h-[52px] bg-[#FAF8F5]/92 backdrop-blur-xl border-t border-[#161614]/10 px-4 flex items-center justify-between gap-3">
          <a
            href="/reservations"
            onClick={(e) => handleLinkClick(e, '/reservations')}
            className="flex-1 inline-flex items-center justify-center gap-2 h-9 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold whitespace-nowrap"
          >
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            Book a Table
          </a>
          <a
            href={orderingSettings.mode === 'request' ? '/order' : '/menu'}
            onClick={(e) =>
              handleLinkClick(e, orderingSettings.mode === 'request' ? '/order' : '/menu')
            }
            className="flex-1 inline-flex items-center justify-center gap-2 h-9 rounded-full bg-white border border-[#161614]/15 text-[#161614] text-xs font-semibold whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            {cartCount > 0
              ? `Order (${cartCount})`
              : orderingSettings.mode === 'request'
                ? 'Order Online'
                : 'View Menu'}
          </a>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-[#161614]/35 backdrop-blur-sm flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div className="w-full max-w-xs h-full bg-[#FAF8F5] p-6 flex flex-col justify-between shadow-2xl overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#161614]/10">
                <span className="font-display text-lg font-bold text-[#161614]">
                  {profile.restaurantName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-11 h-11 rounded-full flex items-center justify-center text-[#161614] hover:bg-black/5"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <nav className="py-6 flex flex-col gap-1">
                {[
                  { label: 'Home', path: '/' },
                  { label: 'Menu', path: '/menu' },
                  { label: 'Reservations', path: '/reservations' },
                  { label: 'Order Online', path: '/order' },
                  { label: 'About Us', path: '/about' },
                  { label: 'Gallery', path: '/gallery' },
                  { label: 'FAQ', path: '/faq' },
                  { label: 'Contact', path: '/contact' },
                  { label: 'Owner Portal', path: '/admin' },
                ].map((item) => {
                  const active = currentPath === item.path;
                  return (
                    <a
                      key={item.path}
                      href={item.path}
                      onClick={(e) => handleLinkClick(e, item.path)}
                      className={`px-3 py-3 rounded-xl text-base font-medium transition-colors ${
                        active
                          ? 'bg-[#161614] text-[#FAF8F5]'
                          : 'text-[#161614] hover:bg-black/5'
                      }`}
                    >
                      {item.label}
                    </a>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-[#161614]/10 space-y-2">
              {telHref && (
                <a
                  href={telHref}
                  className="w-full h-11 rounded-full border border-[#161614]/15 flex items-center justify-center gap-2 text-sm font-medium text-[#161614]"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  Call {profile.phone}
                </a>
              )}
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 rounded-full border border-[#161614]/15 flex items-center justify-center gap-2 text-sm font-medium text-[#161614]"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  WhatsApp Enquiry
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Cart Drawer */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#161614]/35 backdrop-blur-sm flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Order summary"
        >
          <div className="w-full max-w-md h-full bg-[#FAF8F5] flex flex-col shadow-2xl">
            <div className="px-6 py-5 border-b border-[#161614]/10 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-[#161614]">
                  Your Order Request
                </h2>
                <p className="text-xs text-[#57534E]">
                  {cartCount} {cartCount === 1 ? 'item' : 'items'} selected
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close order drawer"
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-black/5 text-[#161614]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <ShoppingBag className="w-8 h-8 mx-auto text-[#57534E]" aria-hidden="true" />
                  <p className="text-sm font-medium text-[#161614]">Your order list is empty</p>
                  <p className="text-xs text-[#57534E] max-w-xs mx-auto">
                    Browse our digital menu to add dishes for takeaway or delivery.
                  </p>
                </div>
              ) : (
                cart.map((entry) => (
                  <div
                    key={entry.key}
                    className="p-4 rounded-2xl bg-white/80 border border-[#161614]/[0.06] flex gap-4 items-center"
                  >
                    <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border border-[#161614]/10">
                      <DishImage
                        src={entry.menuItem.imageUrl}
                        alt={entry.menuItem.name}
                        titleFallback={entry.menuItem.name}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#161614] truncate">
                        {entry.menuItem.name}
                      </p>
                      {entry.selectedOption && (
                        <p className="text-xs text-[#57534E] truncate">{entry.selectedOption}</p>
                      )}
                      <p className="text-xs font-medium text-[#161614] tabular-nums mt-1">
                        {formatPrice(entry.menuItem.price, profile.currencySymbol)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(entry.key, -1)}
                        aria-label={`Decrease quantity of ${entry.menuItem.name}`}
                        className="w-8 h-8 rounded-full border border-[#161614]/15 flex items-center justify-center hover:bg-black/5"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold tabular-nums">
                        {entry.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(entry.key, 1)}
                        aria-label={`Increase quantity of ${entry.menuItem.name}`}
                        className="w-8 h-8 rounded-full border border-[#161614]/15 flex items-center justify-center hover:bg-black/5"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(entry.key)}
                        aria-label={`Remove ${entry.menuItem.name}`}
                        className="w-8 h-8 rounded-full text-[#57534E] hover:text-red-700 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-[#161614]/10 bg-white/80 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#57534E]">Estimated Subtotal</span>
                  <span className="font-semibold text-[#161614] tabular-nums">
                    {formatPrice(subtotal, profile.currencySymbol)}
                    {hasUnpriced ? ' + unpriced items' : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    navigate('/order');
                  }}
                  className="w-full h-12 rounded-full bg-[#161614] text-[#FAF8F5] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#2E2D29] transition-colors"
                >
                  Proceed to Order Checkout
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Configurable Jurisdiction Privacy Consent Banner */}
      {cookieChoice === null && (
        <aside
          aria-label="Privacy preference notice"
          className="fixed bottom-16 md:bottom-5 right-4 left-4 sm:left-auto sm:max-w-sm z-30 glass-card rounded-2xl p-4 shadow-lg"
        >
          <p className="text-xs text-[#161614] leading-relaxed">
            This site uses essential storage for table reservations and order requests. Jurisdiction:{' '}
            <span className="font-medium">{profile.privacyJurisdiction}</span>.{' '}
            <a
              href="/privacy"
              onClick={(e) => handleLinkClick(e, '/privacy')}
              className="underline underline-offset-2 font-medium"
            >
              Privacy Policy
            </a>
            .
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCookieChoice('accepted')}
              className="px-3.5 py-1.5 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold hover:bg-[#2E2D29] transition-colors"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => setCookieChoice('essential')}
              className="px-3.5 py-1.5 rounded-full border border-[#161614]/15 text-[#161614] text-xs font-medium hover:bg-black/5 transition-colors"
            >
              Essential Only
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
