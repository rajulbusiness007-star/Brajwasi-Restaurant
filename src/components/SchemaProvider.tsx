import React, { useEffect } from 'react';
import { useSite } from '../context/SiteContext';
import { isPlaceholderValue } from '../lib/formatters';

const DAY_ABBREV: Record<string, string> = {
  monday: 'Mo',
  tuesday: 'Tu',
  wednesday: 'We',
  thursday: 'Th',
  friday: 'Fr',
  saturday: 'Sa',
  sunday: 'Su',
};

function compactObject<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value) && value.length === 0) continue;
    result[key] = value;
  }
  return result as Partial<T>;
}

export function SchemaProvider({ children }: { children: React.ReactNode }) {
  const { siteData, currentPath } = useSite();

  useEffect(() => {
    const { profile, reservationSettings, menuItems, categories, faqs } = siteData;
    const origin = window.location.origin;
    const pageUrl = currentPath === '/' ? `${origin}/` : `${origin}${currentPath}`;
    const restaurantId = `${origin}/#restaurant`;

    const openDays = reservationSettings.openingHours.filter((d) => d.isOpen);

    const openingHours = openDays.map(
      (d) => `${DAY_ABBREV[d.day] || d.label.slice(0, 2)} ${d.openTime}-${d.closeTime}`
    );

    const openingHoursSpecification = openDays.map((d) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${d.label}`,
      opens: d.openTime,
      closes: d.closeTime,
    }));

    const postalAddress = compactObject({
      '@type': 'PostalAddress',
      streetAddress: profile.address,
      addressLocality: profile.city,
      postalCode: profile.postalCode,
      addressCountry: profile.country,
    });

    const restaurantNode = compactObject({
      '@type': 'Restaurant',
      '@id': restaurantId,
      name: profile.restaurantName,
      url: origin,
      description: isPlaceholderValue(profile.heroIntro) ? undefined : profile.heroIntro,
      servesCuisine: isPlaceholderValue(profile.cuisine) ? undefined : profile.cuisine,
      priceRange: isPlaceholderValue(profile.averagePriceRange)
        ? undefined
        : profile.averagePriceRange,
      telephone: isPlaceholderValue(profile.phone) ? undefined : profile.phone,
      email: isPlaceholderValue(profile.email) ? undefined : profile.email,
      acceptsReservations:
        reservationSettings.mode !== 'external_provider' ||
        Boolean(reservationSettings.externalBookingUrl),
      hasMenu: `${origin}/menu`,
      address: Object.keys(postalAddress).length > 1 ? postalAddress : undefined,
      openingHours,
      openingHoursSpecification,
      sameAs: [profile.instagramUrl, profile.facebookUrl].filter(Boolean),
    });

    const graph: Record<string, unknown>[] = [
      restaurantNode,
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: document.title || profile.restaurantName,
        isPartOf: { '@id': restaurantId },
        about: { '@id': restaurantId },
      },
    ];

    if (currentPath === '/menu') {
      const menuSections = categories
        .map((cat) => {
          const items = menuItems
            .filter((item) => item.category === cat && item.isAvailable)
            .map((item) =>
              compactObject({
                '@type': 'MenuItem',
                name: item.name,
                description: isPlaceholderValue(item.description) ? undefined : item.description,
                offers:
                  item.price !== null
                    ? {
                        '@type': 'Offer',
                        price: item.price.toFixed(2),
                        priceCurrency: profile.currencyCode || 'USD',
                      }
                    : undefined,
              })
            );
          if (items.length === 0) return null;
          return {
            '@type': 'MenuSection',
            name: cat,
            hasMenuItem: items,
          };
        })
        .filter((s): s is NonNullable<typeof s> => s !== null);

      if (menuSections.length > 0) {
        graph.push({
          '@type': 'Menu',
          '@id': `${origin}/menu#menu`,
          url: `${origin}/menu`,
          mainEntityOfPage: { '@id': `${pageUrl}#webpage` },
          hasMenuSection: menuSections,
        });
      }
    }

    if (currentPath === '/faq') {
      const confirmedFaqs = faqs.filter((f) => f.confirmedByOwner);
      if (confirmedFaqs.length > 0) {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${origin}/faq#faq`,
          mainEntity: confirmedFaqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: f.answer,
            },
          })),
        });
      }
    }

    const payload = {
      '@context': 'https://schema.org',
      '@graph': graph,
    };

    let scriptEl = document.head.querySelector(
      '#restaurant-schema-jsonld'
    ) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = 'restaurant-schema-jsonld';
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(payload);
  }, [siteData, currentPath]);

  return <>{children}</>;
}
