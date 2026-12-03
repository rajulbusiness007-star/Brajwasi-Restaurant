import { useSite } from '../context/SiteContext';
import { useSeo } from '../lib/seo';

export function PrivacyPage() {
  const { siteData } = useSite();
  const { profile } = siteData;

  useSeo({
    title: `Privacy Policy — ${profile.restaurantName}`,
    description: `How ${profile.restaurantName} collects and handles table reservation, order request, and enquiry data.`,
    path: '/privacy',
    siteData,
  });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 pt-8 sm:pt-12">
      <article className="glass-surface rounded-[32px] p-8 sm:p-12 space-y-6 text-sm text-[#57534E] leading-relaxed">
        <div className="space-y-2">
          <p className="text-xs font-medium">Operating Jurisdiction: {profile.privacyJurisdiction}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#161614]">
            Privacy Policy
          </h1>
        </div>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#161614]">1. Information We Collect</h2>
          <p>
            When you submit a table reservation, online order request, or contact enquiry with{' '}
            {profile.restaurantName}, we collect only the details necessary to fulfil your request:
            your name, email address, phone number, party details, delivery address (where
            applicable), and any dietary notes you choose to share.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#161614]">2. Payment Information</h2>
          <p>
            This website never stores credit or debit card numbers. When online payments are
            enabled, transactions are processed exclusively by a configured third-party payment
            processor.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#161614]">3. Your Rights &amp; Contact</h2>
          <p>
            To request access, correction, or deletion of your booking or enquiry data under{' '}
            {profile.privacyJurisdiction} requirements, please contact us at {profile.email}.
          </p>
        </section>
      </article>
    </div>
  );
}

export function TermsPage() {
  const { siteData } = useSite();
  const { profile } = siteData;

  useSeo({
    title: `Terms & Conditions — ${profile.restaurantName}`,
    description: `Reservation, takeaway request, allergen disclaimer, and website terms for ${profile.restaurantName}.`,
    path: '/terms',
    siteData,
  });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 pt-8 sm:pt-12">
      <article className="glass-surface rounded-[32px] p-8 sm:p-12 space-y-6 text-sm text-[#57534E] leading-relaxed">
        <div className="space-y-2">
          <p className="text-xs font-medium">{profile.restaurantName}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#161614]">
            Terms &amp; Conditions
          </h1>
        </div>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#161614]">1. Reservations</h2>
          <p>
            Table reservation enquiries are subject to restaurant availability and confirmation.
            Please notify us promptly using the booking lookup tool or by phone if your party size
            changes or you need to cancel.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#161614]">2. Menu &amp; Allergens</h2>
          <p>
            Seasonal ingredients and menu availability may change daily. Guests with severe food
            allergies should inform our staff directly prior to ordering so kitchen protocols can be
            confirmed.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#161614]">3. Governing Jurisdiction</h2>
          <p>
            These terms are configurable for the restaurant&apos;s operating jurisdiction:{' '}
            {profile.privacyJurisdiction}.
          </p>
        </section>
      </article>
    </div>
  );
}
