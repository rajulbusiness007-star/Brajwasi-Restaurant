import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Search,
  Users,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { buildTelHref, formatTime12h } from '../lib/formatters';
import { useSeo } from '../lib/seo';
import { ReservationRecord, SlotAvailability } from '../types/restaurant';

export function ReservationsPage() {
  const { siteData, bookingPrefill } = useSite();
  const { profile, reservationSettings } = siteData;

  useSeo({
    title: `Reservations — ${profile.restaurantName}`,
    description: `Check real-time table availability and request or manage a reservation at ${profile.restaurantName}.`,
    path: '/reservations',
    siteData,
  });

  const todayIso = new Date().toISOString().slice(0, 10);

  const [date, setDate] = useState(bookingPrefill.date || todayIso);
  const [guests, setGuests] = useState(bookingPrefill.guests || 2);
  const [selectedTime, setSelectedTime] = useState(bookingPrefill.time || '');

  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsOpen, setSlotsOpen] = useState(true);
  const [slotsReason, setSlotsReason] = useState<string | undefined>();
  const [slots, setSlots] = useState<SlotAvailability[]>([]);

  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [occasion, setOccasion] = useState('Regular Dining');
  const [specialRequests, setSpecialRequests] = useState('');
  const [consent, setConsent] = useState(false);
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<ReservationRecord | null>(null);
  const [bookingMessage, setBookingMessage] = useState<string>('');

  // Lookup & cancellation state
  const [lookupRef, setLookupRef] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [foundBooking, setFoundBooking] = useState<ReservationRecord | null>(null);
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);

  const telHref = buildTelHref(profile.phone);

  useEffect(() => {
    let active = true;
    async function loadAvailability() {
      setSlotsLoading(true);
      try {
        const res = await fetch(
          `/api/reservations/availability?date=${encodeURIComponent(date)}&guests=${encodeURIComponent(
            String(guests)
          )}`
        );
        if (res.ok && active) {
          const data = (await res.json()) as {
            isOpen: boolean;
            reason?: string;
            slots: SlotAvailability[];
          };
          setSlotsOpen(data.isOpen);
          setSlotsReason(data.reason);
          setSlots(data.slots);
          if (data.slots.length > 0) {
            setSelectedTime((prev) => {
              const stillValid = data.slots.find((s) => s.time === prev && s.available);
              if (stillValid) return prev;
              const firstAvail = data.slots.find((s) => s.available);
              return firstAvail ? firstAvail.time : '';
            });
          } else {
            setSelectedTime('');
          }
        }
      } catch {
        if (active) {
          setSlotsOpen(false);
          setSlotsReason('Could not check availability right now.');
        }
      } finally {
        if (active) setSlotsLoading(false);
      }
    }
    void loadAvailability();
    return () => {
      active = false;
    };
  }, [date, guests]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!selectedTime) {
      setErrorMsg('Please select an available seating time.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          email,
          phone,
          guests,
          date,
          time: selectedTime,
          occasion,
          specialRequests,
          consent,
          website: websiteHoneypot,
        }),
      });
      const data = (await res.json()) as {
        reservation?: ReservationRecord;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.reservation) {
        setErrorMsg(data.error || 'Unable to submit reservation.');
      } else {
        setConfirmedBooking(data.reservation);
        setBookingMessage(data.message || 'Reservation submitted.');
      }
    } catch {
      setErrorMsg('Network error submitting reservation. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setCancelNotice(null);
    setLookupLoading(true);
    try {
      const res = await fetch('/api/reservations/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referenceCode: lookupRef, email: lookupEmail }),
      });
      const data = (await res.json()) as { reservation?: ReservationRecord; error?: string };
      if (!res.ok || !data.reservation) {
        setFoundBooking(null);
        setLookupError(data.error || 'No booking found.');
      } else {
        setFoundBooking(data.reservation);
      }
    } catch {
      setLookupError('Network error looking up reservation.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!foundBooking) return;
    setLookupLoading(true);
    try {
      const res = await fetch('/api/reservations/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceCode: foundBooking.referenceCode,
          email: foundBooking.email,
        }),
      });
      const data = (await res.json()) as {
        reservation?: ReservationRecord;
        message?: string;
        error?: string;
      };
      if (res.ok && data.reservation) {
        setFoundBooking(data.reservation);
        setCancelNotice(data.message || 'Reservation cancelled.');
      } else {
        setLookupError(data.error || 'Unable to cancel reservation.');
      }
    } catch {
      setLookupError('Network error cancelling reservation.');
    } finally {
      setLookupLoading(false);
    }
  };

  if (reservationSettings.mode === 'external_provider') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 pt-10">
        <div className="glass-surface rounded-[32px] p-8 sm:p-12 text-center space-y-5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#161614]">
            Table Reservations
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
            Reservations for {profile.restaurantName} are handled via{' '}
            {reservationSettings.externalProviderName || 'our booking partner'}.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {reservationSettings.externalBookingUrl ? (
              <a
                href={reservationSettings.externalBookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#161614] text-[#FAF8F5] text-sm font-semibold hover:bg-[#2E2D29]"
              >
                Reserve via {reservationSettings.externalProviderName || 'Booking Partner'}
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            ) : null}
            {telHref && (
              <a
                href={telHref}
                className="px-6 py-3 rounded-full bg-white border border-[#161614]/15 text-sm font-semibold text-[#161614]"
              >
                Call {profile.phone}
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-8 sm:pt-12 space-y-10">
      {/* Header */}
      <div className="glass-surface rounded-[32px] p-8 sm:p-10 space-y-3">
        <p className="text-xs font-medium text-[#57534E]">
          {reservationSettings.mode === 'auto_confirm_capacity'
            ? 'Live Capacity Confirmation'
            : 'Reservation Enquiry Flow · Confirmed by Restaurant'}
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#161614]">
          Book a Table
        </h1>
        <p className="text-sm sm:text-base text-[#57534E] max-w-2xl leading-relaxed">
          {reservationSettings.mode === 'auto_confirm_capacity'
            ? 'Available time slots reflect our real-time dining room capacity and service hours.'
            : 'Select an open time slot within service hours to submit a reservation request. A booking is marked pending until confirmed by the restaurant team.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Booking Form or Confirmation */}
        <div className="lg:col-span-8">
          {confirmedBooking ? (
            <div className="glass-surface rounded-[32px] p-8 sm:p-10 space-y-6">
              <div className="flex items-start gap-4">
                <CheckCircle2
                  className="w-7 h-7 text-emerald-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#57534E] tabular-nums">
                    Reference {confirmedBooking.referenceCode}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#161614]">
                    {confirmedBooking.status === 'confirmed'
                      ? 'Table Reservation Confirmed'
                      : 'Reservation Enquiry Received'}
                  </h2>
                  <p className="text-sm text-[#57534E]">{bookingMessage}</p>
                </div>
              </div>

              <div className="rounded-2xl bg-white/80 border border-[#161614]/10 p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#57534E]">Date</p>
                  <p className="font-semibold text-[#161614] tabular-nums">{confirmedBooking.date}</p>
                </div>
                <div>
                  <p className="text-xs text-[#57534E]">Time</p>
                  <p className="font-semibold text-[#161614] tabular-nums">
                    {formatTime12h(confirmedBooking.time)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#57534E]">Party Size</p>
                  <p className="font-semibold text-[#161614] tabular-nums">
                    {confirmedBooking.guests} Guests
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#57534E]">Status</p>
                  <p className="font-semibold text-[#161614]">
                    {confirmedBooking.status === 'confirmed'
                      ? 'Confirmed'
                      : 'Pending Confirmation'}
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#57534E] leading-relaxed">
                Keep your reference code (
                <span className="font-semibold text-[#161614] tabular-nums">
                  {confirmedBooking.referenceCode}
                </span>
                ) and email address ({confirmedBooking.email}) to check status or cancel your booking
                at any time using the lookup panel.
              </p>

              <button
                type="button"
                onClick={() => {
                  setConfirmedBooking(null);
                  setSpecialRequests('');
                }}
                className="px-6 py-3 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold hover:bg-[#2E2D29]"
              >
                Make Another Booking
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="glass-surface rounded-[32px] p-6 sm:p-10 space-y-8"
            >
              {/* Step 1: Date & Guests */}
              <div className="space-y-4">
                <h2 className="font-display text-xl font-bold text-[#161614]">
                  01. Select Date &amp; Party Size
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#161614] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      Preferred Date *
                    </span>
                    <input
                      type="date"
                      min={todayIso}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                      className="w-full h-12 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm text-[#161614]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#161614] flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      Number of Guests *
                    </span>
                    <select
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="w-full h-12 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm text-[#161614]"
                    >
                      {Array.from(
                        { length: reservationSettings.maxGuestsPerBooking },
                        (_, i) => i + 1
                      ).map((num) => (
                        <option key={num} value={num}>
                          {num} {num === 1 ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              {/* Step 2: Live Slot Availability */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-xl font-bold text-[#161614] flex items-center gap-2">
                    <Clock className="w-5 h-5" aria-hidden="true" />
                    02. Available Seating Times
                  </h2>
                  {slotsLoading && (
                    <span className="text-xs text-[#57534E]">Checking capacity...</span>
                  )}
                </div>

                {!slotsOpen ? (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs sm:text-sm text-amber-950">
                    {slotsReason || 'No seating times available for this selection.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                    {slots.map((slot) => {
                      const active = selectedTime === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setSelectedTime(slot.time)}
                          className={`h-11 px-2 rounded-xl text-xs font-semibold tabular-nums transition-colors ${
                            !slot.available
                              ? 'bg-black/5 text-[#57534E]/50 cursor-not-allowed line-through'
                              : active
                                ? 'bg-[#161614] text-[#FAF8F5]'
                                : 'bg-white/85 border border-[#161614]/15 text-[#161614] hover:bg-white'
                          }`}
                        >
                          {slot.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Step 3: Guest Details */}
              <div className="space-y-4">
                <h2 className="font-display text-xl font-bold text-[#161614]">
                  03. Guest Details
                </h2>

                {/* Honeypot anti-spam field */}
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#161614]">Full Name *</span>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full h-11 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#161614]">Email Address *</span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-11 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#161614]">Phone Number *</span>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 555 000 0000"
                      className="w-full h-11 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#161614]">Occasion</span>
                    <select
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value)}
                      className="w-full h-11 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
                    >
                      <option value="Regular Dining">Regular Dining</option>
                      <option value="Birthday">Birthday</option>
                      <option value="Anniversary">Anniversary</option>
                      <option value="Business Meal">Business Meal</option>
                      <option value="Family Gathering">Family Gathering</option>
                    </select>
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#161614]">
                    Dietary Requirements or Seating Requests
                  </span>
                  <textarea
                    rows={3}
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="Allergies, high chair, accessibility needs, or table notes..."
                    className="w-full p-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
                  />
                </label>

                <label className="flex items-start gap-2.5 text-xs text-[#57534E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    required
                    className="mt-0.5 rounded border-[#161614]/30"
                  />
                  <span>
                    I agree to {profile.restaurantName} storing my reservation details to manage
                    this booking.
                  </span>
                </label>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-2.5 text-xs text-red-900"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !slotsOpen || !selectedTime}
                className="w-full sm:w-auto px-8 h-12 rounded-full bg-[#161614] text-[#FAF8F5] text-sm font-semibold hover:bg-[#2E2D29] disabled:opacity-50 transition-colors"
              >
                {submitting
                  ? 'Submitting...'
                  : reservationSettings.mode === 'auto_confirm_capacity'
                    ? 'Confirm Table Reservation'
                    : 'Submit Reservation Request'}
              </button>
            </form>
          )}
        </div>

        {/* Right: Booking Policy & Lookup / Cancel */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="glass-card rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#161614]">
              Modifications &amp; Cancellations
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
              {reservationSettings.cancellationNotice}
            </p>
            {telHref && (
              <p className="text-xs font-semibold text-[#161614]">
                Front Desk:{' '}
                <a href={telHref} className="underline underline-offset-4">
                  {profile.phone}
                </a>
              </p>
            )}
          </div>

          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#161614] flex items-center gap-2">
              <Search className="w-4 h-4" aria-hidden="true" />
              Manage Existing Booking
            </h2>
            <form onSubmit={handleLookup} className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#161614]">Reference Code</span>
                <input
                  type="text"
                  required
                  value={lookupRef}
                  onChange={(e) => setLookupRef(e.target.value)}
                  placeholder="RES-XXXXXX"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/90 border border-[#161614]/15 text-xs uppercase tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#161614]">Booking Email</span>
                <input
                  type="email"
                  required
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/90 border border-[#161614]/15 text-xs"
                />
              </label>
              <button
                type="submit"
                disabled={lookupLoading}
                className="w-full h-10 rounded-full bg-white border border-[#161614]/20 text-xs font-semibold text-[#161614] hover:bg-black/5 transition-colors"
              >
                {lookupLoading ? 'Searching...' : 'Find Booking'}
              </button>
            </form>

            {lookupError && (
              <p role="alert" className="text-xs text-red-800">
                {lookupError}
              </p>
            )}
            {cancelNotice && <p className="text-xs text-emerald-800 font-medium">{cancelNotice}</p>}

            {foundBooking && (
              <div className="rounded-2xl bg-white/80 border border-[#161614]/10 p-4 space-y-2 text-xs">
                <div className="flex justify-between font-bold text-[#161614]">
                  <span className="tabular-nums">{foundBooking.referenceCode}</span>
                  <span className="capitalize">{foundBooking.status.replace('_', ' ')}</span>
                </div>
                <p className="text-[#57534E] tabular-nums">
                  {foundBooking.date} at {formatTime12h(foundBooking.time)} · {foundBooking.guests}{' '}
                  guests
                </p>
                {foundBooking.status !== 'cancelled' && foundBooking.status !== 'declined' && (
                  <button
                    type="button"
                    onClick={handleCancelBooking}
                    disabled={lookupLoading}
                    className="mt-2 w-full h-9 rounded-full border border-red-300 text-red-800 font-semibold hover:bg-red-50 transition-colors"
                  >
                    Cancel This Reservation
                  </button>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
