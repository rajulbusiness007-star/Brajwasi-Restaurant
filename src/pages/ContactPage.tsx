import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import {
  buildDirectionsHref,
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
  formatTime12h,
} from '../lib/formatters';
import { useSeo } from '../lib/seo';

export function ContactPage() {
  const { siteData } = useSite();
  const { profile, reservationSettings } = siteData;

  useSeo({
    title: `Contact & Directions — ${profile.restaurantName}`,
    description: `Address, phone, WhatsApp, opening hours, directions, and direct enquiry form for ${profile.restaurantName}.`,
    path: '/contact',
    siteData,
  });

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('General Enquiry');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const telHref = buildTelHref(profile.phone);
  const mailHref = buildMailtoHref(profile.email);
  const waHref = buildWhatsAppHref(
    profile.whatsappNumber,
    `Hello ${profile.restaurantName}, I have a question.`
  );
  const directionsHref = buildDirectionsHref(profile);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSentMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          subject,
          message,
          consent,
          website: websiteHoneypot,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not send enquiry.');
      } else {
        setSentMessage(data.message || 'Your message has been sent.');
        setName('');
        setEmail('');
        setPhone('');
        setMessage('');
        setConsent(false);
      }
    } catch {
      setErrorMsg('Network error sending enquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-8 sm:pt-12 space-y-10">
      <div className="glass-surface rounded-[32px] p-8 sm:p-10 space-y-3">
        <p className="text-xs font-medium text-[#57534E]">Get in Touch</p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#161614]">
          Contact &amp; Directions
        </h1>
        <p className="text-sm sm:text-base text-[#57534E] max-w-2xl leading-relaxed">
          Reach our hospitality desk for private events, group dining, dietary questions, or
          general enquiries.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Direct Channels & Hours */}
        <div className="lg:col-span-5 space-y-6">
          <div className="glass-card rounded-3xl p-7 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#57534E] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                Location
              </p>
              <p className="text-base font-semibold text-[#161614] leading-snug">
                {[profile.address, profile.city, profile.postalCode, profile.country]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              {directionsHref ? (
                <a
                  href={directionsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#161614] underline underline-offset-4 pt-1"
                >
                  Open in Google Maps
                </a>
              ) : (
                <p className="text-xs text-[#57534E]">
                  Configure address or Google Maps link in the Owner Portal to enable one-tap
                  directions.
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-[#161614]/[0.08] space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-[#57534E] flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  Phone
                </span>
                {telHref ? (
                  <a
                    href={telHref}
                    className="text-sm font-semibold text-[#161614] hover:underline tabular-nums"
                  >
                    {profile.phone}
                  </a>
                ) : (
                  <span className="text-sm text-[#57534E]">{profile.phone}</span>
                )}
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-[#57534E] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  Email
                </span>
                {mailHref ? (
                  <a
                    href={mailHref}
                    className="text-sm font-semibold text-[#161614] hover:underline"
                  >
                    {profile.email}
                  </a>
                ) : (
                  <span className="text-sm text-[#57534E]">{profile.email}</span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              {telHref && (
                <a
                  href={telHref}
                  className="flex-1 h-11 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#2E2D29]"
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
                  className="flex-1 h-11 rounded-full bg-white border border-[#161614]/15 text-[#161614] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-black/5"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  WhatsApp Us
                </a>
              )}
            </div>
          </div>

          <div className="glass-card rounded-3xl p-7 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#161614] flex items-center gap-2">
                <Clock className="w-4 h-4" aria-hidden="true" />
                Service Hours
              </h2>
              {!profile.openingHoursVerified && (
                <span className="text-xs text-[#57534E]">Configurable schedule</span>
              )}
            </div>

            <dl className="space-y-2 text-xs sm:text-sm">
              {reservationSettings.openingHours.map((row) => (
                <div
                  key={row.day}
                  className="flex items-center justify-between py-1.5 border-b border-[#161614]/[0.05] last:border-0"
                >
                  <dt className="font-medium text-[#161614]">{row.label}</dt>
                  <dd className="text-[#57534E] tabular-nums">
                    {row.isOpen
                      ? `${formatTime12h(row.openTime)} – ${formatTime12h(row.closeTime)}`
                      : 'Closed'}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Right: Contact Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 glass-surface rounded-[32px] p-7 sm:p-10 space-y-5"
        >
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-[#161614]">
              Send an Enquiry
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E]">
              Messages are saved securely and delivered to the restaurant management inbox.
            </p>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#161614]">Name *</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-11 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#161614]">Email *</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#161614]">Phone (optional)</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-11 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#161614]">Topic *</span>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full h-11 px-4 rounded-2xl bg-white/90 border border-[#161614]/15 text-sm"
              >
                <option value="General Enquiry">General Enquiry</option>
                <option value="Private Dining & Events">Private Dining &amp; Events</option>
                <option value="Dietary & Allergen Question">Dietary &amp; Allergen Question</option>
                <option value="Press or Partnerships">Press or Partnerships</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#161614]">Message *</span>
            <textarea
              required
              minLength={10}
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can our team assist you?"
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
              I agree to {profile.restaurantName} using my details to reply to this enquiry.
            </span>
          </label>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-2.5 text-xs text-red-900"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {sentMessage && (
            <div
              role="status"
              className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-2.5 text-xs text-emerald-950"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{sentMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="px-8 h-12 rounded-full bg-[#161614] text-[#FAF8F5] text-sm font-semibold hover:bg-[#2E2D29] disabled:opacity-50 transition-colors"
          >
            {submitting ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
}
