export function isPlaceholderValue(value: string | undefined | null): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  return trimmed.length === 0 || (trimmed.startsWith('[') && trimmed.endsWith(']'));
}

export function formatPrice(price: number | null | undefined, currencySymbol = '$'): string {
  if (price === null || price === undefined || Number.isNaN(price)) {
    return '[Price TBD]';
  }
  return `${currencySymbol}${price.toFixed(2)}`;
}

export function buildTelHref(phone: string): string | null {
  if (isPlaceholderValue(phone)) return null;
  const cleaned = phone.replace(/[^\d+]/g, '');
  return cleaned.length >= 7 ? `tel:${cleaned}` : null;
}

export function buildMailtoHref(email: string): string | null {
  if (isPlaceholderValue(email)) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? `mailto:${email.trim()}` : null;
}

export function buildWhatsAppHref(whatsappNumber: string, text?: string): string | null {
  if (isPlaceholderValue(whatsappNumber)) return null;
  const digits = whatsappNumber.replace(/[^\d]/g, '');
  if (digits.length < 7) return null;
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${digits}${query}`;
}

export function buildDirectionsHref(profile: {
  directionsUrl: string;
  mapQuery: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
}): string | null {
  if (profile.directionsUrl && /^https?:\/\//i.test(profile.directionsUrl.trim())) {
    return profile.directionsUrl.trim();
  }
  if (profile.mapQuery && !isPlaceholderValue(profile.mapQuery)) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(profile.mapQuery.trim())}`;
  }
  const parts = [profile.address, profile.city, profile.postalCode, profile.country]
    .filter((p) => !isPlaceholderValue(p))
    .map((p) => p.trim());
  if (parts.length === 0) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(', '))}`;
}

export function formatTime12h(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  if (Number.isNaN(hRaw) || Number.isNaN(mRaw)) return hhmm;
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h12}:${String(mRaw).padStart(2, '0')} ${period}`;
}
