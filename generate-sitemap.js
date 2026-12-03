import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

const ROOT_DIR = process.cwd();
const APP_TSX_PATH = path.resolve(ROOT_DIR, 'src/App.tsx');
const PUBLIC_DIR = path.resolve(ROOT_DIR, 'public');
const OUTPUT_SITEMAP_PATH = path.resolve(PUBLIC_DIR, 'sitemap.xml');

const EXCLUDED_ROUTES = new Set(['/admin']);

const ROUTE_METADATA = {
  '/': { changefreq: 'weekly', priority: '1.0' },
  '/menu': { changefreq: 'weekly', priority: '0.9' },
  '/reservations': { changefreq: 'weekly', priority: '0.9' },
  '/order': { changefreq: 'weekly', priority: '0.8' },
  '/about': { changefreq: 'monthly', priority: '0.8' },
  '/gallery': { changefreq: 'monthly', priority: '0.8' },
  '/contact': { changefreq: 'monthly', priority: '0.8' },
  '/faq': { changefreq: 'monthly', priority: '0.7' },
  '/privacy': { changefreq: 'monthly', priority: '0.4' },
  '/terms': { changefreq: 'monthly', priority: '0.4' },
};

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeBaseUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === 'MY_APP_URL') {
    return 'http://localhost:3000';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      const cleanPath = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '');
      return `${parsed.protocol}//${parsed.host}${cleanPath}`;
    }
  } catch {
    // Fall back to localhost when APP_URL is not a valid URL
  }
  return 'http://localhost:3000';
}

function extractRoutesFromAppTsx(sourceText) {
  const routeRegex = /case\s+['"]([^'"]+)['"]\s*:/g;
  const routes = [];
  const seen = new Set();

  let match;
  while ((match = routeRegex.exec(sourceText)) !== null) {
    const routePath = match[1];
    if (!routePath.startsWith('/') || EXCLUDED_ROUTES.has(routePath) || seen.has(routePath)) {
      continue;
    }
    seen.add(routePath);
    routes.push(routePath);
  }

  return routes;
}

function buildSitemapXml(baseUrl, routes) {
  const lastmod = new Date().toISOString().slice(0, 10);
  const urlEntries = routes
    .map((routePath) => {
      const meta = ROUTE_METADATA[routePath] || { changefreq: 'monthly', priority: '0.7' };
      const loc = routePath === '/' ? `${baseUrl}/` : `${baseUrl}${routePath}`;
      return [
        '  <url>',
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${escapeXml(lastmod)}</lastmod>`,
        `    <changefreq>${meta.changefreq}</changefreq>`,
        `    <priority>${meta.priority}</priority>`,
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlEntries,
    '</urlset>',
    '',
  ].join('\n');
}

function main() {
  if (!fs.existsSync(APP_TSX_PATH)) {
    throw new Error(`Could not find ${APP_TSX_PATH}`);
  }

  const appSource = fs.readFileSync(APP_TSX_PATH, 'utf8');
  const routes = extractRoutesFromAppTsx(appSource);

  if (routes.length === 0) {
    throw new Error('No routes found in src/App.tsx');
  }

  const cliUrlArg = process.argv.find((arg) => arg.startsWith('--url='))?.slice('--url='.length);
  const baseUrl = normalizeBaseUrl(cliUrlArg || process.env.APP_URL);
  const sitemapXml = buildSitemapXml(baseUrl, routes);

  if (!fs.existsSync(PUBLIC_DIR)) {
    fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  }

  fs.writeFileSync(OUTPUT_SITEMAP_PATH, sitemapXml, 'utf8');
  console.log(
    `Generated public/sitemap.xml (${routes.length} routes) for ${baseUrl}`
  );
}

main();
