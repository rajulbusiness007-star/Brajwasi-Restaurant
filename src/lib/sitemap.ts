export interface SitemapRoute {
  path: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}

export const SITE_ROUTES: SitemapRoute[] = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/menu', changefreq: 'weekly', priority: '0.9' },
  { path: '/reservations', changefreq: 'weekly', priority: '0.9' },
  { path: '/order', changefreq: 'weekly', priority: '0.8' },
  { path: '/about', changefreq: 'monthly', priority: '0.8' },
  { path: '/gallery', changefreq: 'monthly', priority: '0.8' },
  { path: '/contact', changefreq: 'monthly', priority: '0.8' },
  { path: '/faq', changefreq: 'monthly', priority: '0.7' },
  { path: '/privacy', changefreq: 'monthly', priority: '0.4' },
  { path: '/terms', changefreq: 'monthly', priority: '0.4' },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function normalizeBaseUrl(rawUrl?: string | null): string {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === 'MY_APP_URL') {
    return 'http://localhost:3000';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return `${parsed.protocol}//${parsed.host}${parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '')}`;
    }
  } catch {
    // Fall through to default URL
  }
  return 'http://localhost:3000';
}

export function buildSitemapXml(
  rawBaseUrl: string,
  options?: { includeOrderRoute?: boolean; lastmod?: string }
): string {
  const baseUrl = normalizeBaseUrl(rawBaseUrl);
  const lastmod = options?.lastmod || new Date().toISOString().slice(0, 10);
  const includeOrder = options?.includeOrderRoute ?? true;

  const routes = SITE_ROUTES.filter((route) => includeOrder || route.path !== '/order');

  const urlNodes = routes
    .map((route) => {
      const fullLoc = route.path === '/' ? `${baseUrl}/` : `${baseUrl}${route.path}`;
      return [
        '  <url>',
        `    <loc>${escapeXml(fullLoc)}</loc>`,
        `    <lastmod>${escapeXml(lastmod)}</lastmod>`,
        `    <changefreq>${route.changefreq}</changefreq>`,
        `    <priority>${route.priority}</priority>`,
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlNodes,
    '</urlset>',
    '',
  ].join('\n');
}
