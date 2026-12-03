import { useEffect } from 'react';
import { PublicSiteData } from '../types/restaurant';

interface SeoOptions {
  title: string;
  description: string;
  path: string;
  siteData: PublicSiteData;
}

function setMetaTag(selector: string, attrName: string, attrValue: string, content: string): void {
  let el = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function useSeo({ title, description, path, siteData }: SeoOptions): void {
  useEffect(() => {
    const brandName = siteData.profile.restaurantName || '[Restaurant Name]';
    const fullTitle = title.includes(brandName) ? title : `${title} | ${brandName}`;
    document.title = fullTitle;

    const canonicalUrl = `${window.location.origin}${path === '/' ? '/' : path}`;

    setMetaTag('meta[name="description"]', 'name', 'description', description);
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description);

    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [title, description, path, siteData]);
}
