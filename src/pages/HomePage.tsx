import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  ShoppingBag,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { GENERATED_IMAGES } from '../data/defaultStore';
import {
  buildDirectionsHref,
  buildTelHref,
  buildWhatsAppHref,
  formatPrice,
  isPlaceholderValue,
} from '../lib/formatters';
import { useSeo } from '../lib/seo';
import { DishImage } from '../components/DishImage';

export function HomePage() {
  const { siteData, navigate, addToCart, setBookingPrefill } = useSite();
  const { profile, menuItems, categories, reviews, offers, orderingSettings } = siteData;

  const todayIso = new Date().toISOString().slice(0, 10);
  const [quickDate, setQuickDate] = useState(todayIso);
  const [quickTime, setQuickTime] = useState('19:00');
  const [quickGuests, setQuickGuests] = useState(2);

  useSeo({
    title: `${profile.restaurantName} — ${profile.cuisine} Dining & Reservations`,
    description: `${profile.heroIntro} Explore our digital menu, book a table, or contact ${profile.restaurantName}.`,
    path: '/',
    siteData,
  });

  const signatureDishes = menuItems.filter((item) => item.isSignature && item.isAvailable).slice(0, 3);
  const heroDish = menuItems.find((item) => item.isSignature && item.imageUrl) || menuItems[0];

  const telHref = buildTelHref(profile.phone);
  const waHref = buildWhatsAppHref(profile.whatsappNumber, `Hello ${profile.restaurantName}, I have an enquiry.`);
  const directionsHref = buildDirectionsHref(profile);

  const handleQuickReserveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBookingPrefill({
      date: quickDate,
      time: quickTime,
      guests: quickGuests,
    });
    navigate('/reservations');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-6 sm:pt-10 space-y-20 sm:space-y-24">
      {/* 1. Hero Section */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="glass-surface rounded-[32px] p-6 sm:p-10 lg:p-14"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 border border-[#161614]/10 text-xs sm:text-sm font-medium text-[#57534E] shadow-xs">
              <span>{profile.restaurantType}</span>
              <span aria-hidden="true" className="text-[#C69C53]">·</span>
              <span>{profile.cuisine}</span>
              {!isPlaceholderValue(profile.averagePriceRange) && (
                <>
                  <span aria-hidden="true" className="text-[#C69C53]">·</span>
                  <span>{profile.averagePriceRange}</span>
                </>
              )}
            </span>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-[-0.025em] leading-[1.08] text-[#161614] text-balance">
              {profile.heroHeadline}
            </h1>

            <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-xl">
              {profile.heroIntro}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <motion.a
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                href="/reservations"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/reservations');
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#161614] text-[#FAF8F5] text-sm font-semibold hover:bg-[#2E2D29] transition-colors duration-150 whitespace-nowrap shadow-md shadow-[#161614]/15"
              >
                Book a Table
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </motion.a>

              <motion.a
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                href="/menu"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/menu');
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/85 border border-[#161614]/15 text-[#161614] text-sm font-semibold hover:bg-white transition-colors duration-150 whitespace-nowrap"
              >
                View Menu
              </motion.a>

              {orderingSettings.mode === 'request' && (
                <a
                  href="/order"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/order');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold text-[#161614] underline underline-offset-4 hover:text-[#57534E] whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  Order Online
                </a>
              )}
            </div>

            <div className="pt-4 border-t border-[#161614]/[0.08] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#57534E]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#161614]" aria-hidden="true" />
                {profile.address}, {profile.city}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-4 h-4 text-[#161614]" aria-hidden="true" />
                {profile.openingHoursSummary}
              </span>
            </div>
          </div>

          {/* Right Hero Visual Plate */}
          <div className="lg:col-span-5 flex justify-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-72 h-72 sm:w-96 sm:h-96 rounded-full p-3 bg-white/60 border border-white/80 shadow-[0_32px_64px_-24px_rgba(22,22,20,0.22)]"
            >
              <div className="w-full h-full rounded-full overflow-hidden">
                <DishImage
                  src={heroDish?.imageUrl || GENERATED_IMAGES.heroBowl}
                  alt={heroDish?.name || 'Featured seasonal dish'}
                  titleFallback={heroDish?.name || 'Featured Dish'}
                  lazy={false}
                />
              </div>
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* 2. Signature Dishes — Frosted Floating Plate Cards */}
      <section aria-labelledby="signature-heading" className="space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#57534E]">From Our Kitchen</p>
            <h2
              id="signature-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#161614] text-balance"
            >
              Signature Dishes
            </h2>
          </div>
          <a
            href="/menu"
            onClick={(e) => {
              e.preventDefault();
              navigate('/menu');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#161614] hover:text-[#57534E] transition-colors whitespace-nowrap"
          >
            View Full Menu
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-12">
          {signatureDishes.map((dish) => (
            <article
              key={dish.id}
              className="glass-card rounded-3xl px-6 pb-6 pt-24 relative flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1"
            >
              {/* Floating Circular Dish Plate */}
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-32 h-32 rounded-full p-1.5 bg-white/85 border border-white shadow-[0_18px_36px_-12px_rgba(22,22,20,0.2)]">
                <div className="w-full h-full rounded-full overflow-hidden">
                  <DishImage
                    src={dish.imageUrl}
                    alt={dish.name}
                    titleFallback={dish.name}
                  />
                </div>
              </div>

              <div className="space-y-2.5 text-center sm:text-left">
                <p className="text-xs text-[#57534E]">
                  <span>{dish.category}</span>
                  {dish.dietaryLabels.length > 0 && (
                    <>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>{dish.dietaryLabels.join(' · ')}</span>
                    </>
                  )}
                </p>
                <h3 className="font-display text-lg font-bold text-[#161614] leading-snug">
                  {dish.name}
                </h3>
                <p className="text-sm text-[#57534E] leading-relaxed line-clamp-3">
                  {dish.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#161614]/[0.07] flex items-center justify-between gap-3">
                <span className="text-base font-bold text-[#161614] tabular-nums">
                  {formatPrice(dish.price, profile.currencySymbol)}
                </span>
                {orderingSettings.mode === 'request' ? (
                  <button
                    type="button"
                    onClick={() => addToCart(dish, 1, dish.customizationOptions[0])}
                    aria-label={`Add ${dish.name} to order`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold hover:bg-[#2E2D29] transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('/menu')}
                    className="text-xs font-semibold text-[#161614] underline underline-offset-4 hover:text-[#57534E]"
                  >
                    Details
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3. Food Categories & Restaurant Story / Craft Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 glass-surface rounded-[32px] p-8 sm:p-10 flex flex-col justify-between space-y-8">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#57534E]">Our Story &amp; Kitchen</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#161614] text-balance">
              {profile.storyTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              {profile.storyBody}
            </p>
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              {profile.philosophyBody}
            </p>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#161614]/[0.08]">
            <p className="text-xs font-semibold text-[#161614]">Browse Menu Categories</p>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => navigate(`/menu?category=${encodeURIComponent(cat)}`)}
                  className="px-4 py-2 rounded-xl bg-white/80 border border-[#161614]/10 text-xs font-semibold text-[#161614] hover:bg-[#161614] hover:text-[#FAF8F5] transition-colors whitespace-nowrap"
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-[32px] overflow-hidden glass-surface p-3 flex flex-col">
          <div className="relative flex-1 min-h-[300px] lg:h-full rounded-[24px] overflow-hidden">
            <DishImage
              src={GENERATED_IMAGES.chefCraft}
              alt="Chef plating a dish at the open kitchen pass"
              titleFallback="Kitchen Craft"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 4. Why Choose Us + Restaurant Experience */}
      <section className="space-y-8">
        <div className="glass-surface rounded-[32px] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-3">
            <div className="w-full h-64 sm:h-80 lg:h-full min-h-[280px] rounded-[24px] overflow-hidden">
              <DishImage
                src={GENERATED_IMAGES.interior}
                alt="Restaurant dining room interior with natural oak tables and warm light"
                titleFallback="Dining Room"
              />
            </div>
          </div>
          <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-center space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#57534E]">The Dining Room</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#161614]">
                Designed for Unhurried Gatherings
              </h2>
            </div>
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              {profile.experienceSummary}
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/about');
                }}
                className="px-5 py-2.5 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold hover:bg-[#2E2D29] transition-colors"
              >
                About Our Kitchen
              </a>
              <a
                href="/gallery"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/gallery');
                }}
                className="px-5 py-2.5 rounded-full bg-white/85 border border-[#161614]/15 text-[#161614] text-xs font-semibold hover:bg-white transition-colors"
              >
                Explore Gallery
              </a>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {profile.differentiators.map((item, idx) => (
            <div key={item.title} className="glass-card rounded-3xl p-7 space-y-2.5">
              <p className="text-xs font-medium text-[#57534E] tabular-nums">
                0{idx + 1}. Hospitality Standard
              </p>
              <h3 className="font-display text-lg font-bold text-[#161614]">{item.title}</h3>
              <p className="text-sm text-[#57534E] leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Verified Reviews & Seasonal Offers (Zero Fabricated Content) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Verified Reviews */}
        <div className="lg:col-span-7 glass-surface rounded-[32px] p-8 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#57534E]">Guest Feedback</p>
              <h2 className="font-display text-2xl font-bold text-[#161614]">
                Verified Guest Reviews
              </h2>
            </div>
            {profile.googleReviewsUrl && (
              <a
                href={profile.googleReviewsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-[#161614] underline underline-offset-4"
              >
                Read on Google Reviews
              </a>
            )}
          </div>

          {reviews.length === 0 ? (
            <div className="rounded-2xl bg-white/60 border border-[#161614]/[0.06] p-6 space-y-2">
              <p className="text-sm font-medium text-[#161614]">
                No guest reviews published yet
              </p>
              <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                We only display verified guest reviews. Connect your Google Business Profile link or
                add verified reviews inside the Owner Portal.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {reviews.map((rev) => (
                <blockquote
                  key={rev.id}
                  className="rounded-2xl bg-white/75 border border-[#161614]/[0.06] p-5 space-y-3"
                >
                  <p className="text-xs text-[#57534E] tabular-nums">
                    {rev.rating.toFixed(1)} / 5 · {rev.source} · {rev.dateText}
                  </p>
                  <p className="text-sm text-[#161614] leading-relaxed">&ldquo;{rev.comment}&rdquo;</p>
                  <footer className="text-xs font-semibold text-[#161614]">{rev.authorName}</footer>
                </blockquote>
              ))}
            </div>
          )}
        </div>

        {/* Special Offers & Seasonal Events */}
        <div className="lg:col-span-5 glass-surface rounded-[32px] p-8 sm:p-10 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#57534E]">Seasonal Calendar</p>
            <h2 className="font-display text-2xl font-bold text-[#161614]">
              Offers &amp; Special Events
            </h2>
          </div>

          {offers.length === 0 ? (
            <div className="rounded-2xl bg-white/60 border border-[#161614]/[0.06] p-6 space-y-4">
              <p className="text-sm font-medium text-[#161614]">
                Seasonal Tasting &amp; Private Gatherings
              </p>
              <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                Current seasonal menus and verified promotions are published here when active.
                Planning a celebration or group dinner?
              </p>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/contact');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#161614] underline underline-offset-4"
              >
                Enquire About Private Dining
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          ) : (
            <div className="space-y-4">
              {offers.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-2xl bg-white/75 border border-[#161614]/[0.06] p-5 space-y-2"
                >
                  <p className="text-xs text-[#57534E]">
                    {offer.subtitle} · Valid until {offer.validUntil}
                  </p>
                  <h3 className="font-display text-base font-bold text-[#161614]">{offer.title}</h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">{offer.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. Reservation Bar & Location Section */}
      <section className="space-y-8">
        <div className="glass-surface rounded-[32px] p-8 sm:p-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#57534E]">Reserve Your Table</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#161614]">
                Want to Reserve a Table?
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#57534E] max-w-md">
              Select your preferred date, seating time, and party size to view real-time kitchen
              capacity availability.
            </p>
          </div>

          <form
            onSubmit={handleQuickReserveSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
          >
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#161614] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                Date
              </span>
              <input
                type="date"
                min={todayIso}
                value={quickDate}
                onChange={(e) => setQuickDate(e.target.value)}
                required
                className="w-full h-12 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm text-[#161614] focus:outline-none focus:ring-2 focus:ring-[#161614]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#161614] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                Preferred Time
              </span>
              <select
                value={quickTime}
                onChange={(e) => setQuickTime(e.target.value)}
                className="w-full h-12 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm text-[#161614] focus:outline-none focus:ring-2 focus:ring-[#161614]"
              >
                {['12:00', '13:00', '14:00', '18:00', '19:00', '19:30', '20:00', '21:00'].map(
                  (t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  )
                )}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#161614] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                Guests
              </span>
              <select
                value={quickGuests}
                onChange={(e) => setQuickGuests(Number(e.target.value))}
                className="w-full h-12 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm text-[#161614] focus:outline-none focus:ring-2 focus:ring-[#161614]"
              >
                {Array.from({ length: siteData.reservationSettings.maxGuestsPerBooking }, (_, i) => i + 1).map(
                  (num) => (
                    <option key={num} value={num}>
                      {num} {num === 1 ? 'Guest' : 'Guests'}
                    </option>
                  )
                )}
              </select>
            </label>

            <button
              type="submit"
              className="h-12 px-6 rounded-full bg-[#161614] text-[#FAF8F5] text-sm font-semibold hover:bg-[#2E2D29] transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              Check Availability
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        {/* Location & Contact Quick Strip */}
        <div className="glass-card rounded-[32px] p-8 sm:p-10 grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#57534E]">Location</p>
            <h3 className="font-display text-lg font-bold text-[#161614]">Find Us</h3>
            <p className="text-sm text-[#57534E] leading-relaxed">
              {[profile.address, profile.city, profile.postalCode, profile.country]
                .filter(Boolean)
                .join(', ')}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#57534E]">Service Schedule</p>
            <h3 className="font-display text-lg font-bold text-[#161614]">Opening Hours</h3>
            <p className="text-sm text-[#57534E] tabular-nums">{profile.openingHoursSummary}</p>
          </div>

          <div className="flex flex-wrap gap-3 md:justify-end">
            {directionsHref ? (
              <a
                href={directionsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold hover:bg-[#2E2D29] transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                Get Directions
              </a>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold hover:bg-[#2E2D29] transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                Location &amp; Contact
              </button>
            )}
            {telHref && (
              <a
                href={telHref}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white border border-[#161614]/15 text-[#161614] text-xs font-semibold hover:bg-black/5 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                Call Now
              </a>
            )}
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white border border-[#161614]/15 text-[#161614] text-xs font-semibold hover:bg-black/5 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                WhatsApp
              </a>
            )}
            {!telHref && !waHref && (
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white border border-[#161614]/15 text-[#161614] text-xs font-semibold hover:bg-black/5 transition-colors"
              >
                <UtensilsCrossed className="w-3.5 h-3.5" aria-hidden="true" />
                Browse Menu
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
