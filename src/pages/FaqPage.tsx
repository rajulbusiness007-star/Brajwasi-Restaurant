import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSeo } from '../lib/seo';

export function FaqPage() {
  const { siteData, navigate } = useSite();
  const { profile, faqs } = siteData;
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);

  useSeo({
    title: `Frequently Asked Questions — ${profile.restaurantName}`,
    description: `Answers to common questions about reservations, dietary options, takeaway, parking, and private events at ${profile.restaurantName}.`,
    path: '/faq',
    siteData,
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 pt-8 sm:pt-12 space-y-10">
      <div className="glass-surface rounded-[32px] p-8 sm:p-10 space-y-3">
        <p className="text-xs font-medium text-[#57534E]">Guest Information</p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#161614]">
          Frequently Asked Questions
        </h1>
        <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
          Clear answers about booking a table, dietary accommodations, takeaway, and visiting{' '}
          {profile.restaurantName}.
        </p>
      </div>

      <div className="space-y-3">
        {faqs.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div key={faq.id} className="glass-card rounded-3xl overflow-hidden">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 hover:bg-white/40 transition-colors"
              >
                <span className="font-display text-base sm:text-lg font-semibold text-[#161614]">
                  {faq.question}
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-[#57534E] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="px-6 pb-6 pt-1 text-sm text-[#57534E] leading-relaxed space-y-2 border-t border-[#161614]/[0.06]">
                  <p>{faq.answer}</p>
                  {!faq.confirmedByOwner && (
                    <p className="text-xs text-[#57534E]/80">
                      Pending owner confirmation in the Owner Portal.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="glass-surface rounded-[32px] p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#161614]">Still have a question?</h2>
          <p className="text-sm text-[#57534E]">Contact our team directly for personalised help.</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/contact')}
          className="px-6 py-3 rounded-full bg-[#161614] text-[#FAF8F5] text-xs font-semibold hover:bg-[#2E2D29] whitespace-nowrap"
        >
          Contact Us
        </button>
      </div>
    </div>
  );
}
