# Restaurant Website & Hospitality Platform

A full-stack, mobile-first restaurant website built with React, TypeScript, Tailwind CSS v4, Vite, and Express.

## Features Included

- **Homepage (`/`)**: Atmospheric frosted-glass hospitality layout featuring hero showcase, signature dishes, menu category navigation, kitchen story, dining experience, verified reviews section, seasonal offers, quick reservation launcher, and location/contact strip.
- **Digital Menu (`/menu`)**: Category tabs, live keyword search, dietary filters (`Vegetarian`, `Vegan`, `Gluten-Free`, `Dairy-Free`, `Spicy`), allergen disclosures, preparation options, optional PDF download link, and quick add-to-order actions.
- **Table Reservations (`/reservations`)**: Real-time backend capacity and opening-hours slot availability check, past-date prevention, honeypot spam trap, rate limiting, unique booking reference code, and self-service booking lookup/cancellation.
- **Online Ordering (`/order`)**: Supports Direct Order Requests (pickup or delivery with server-verified pricing — no card details stored), External Provider redirect, or Disabled mode.
- **About Us (`/about`), Gallery (`/gallery`), Contact (`/contact`), FAQ (`/faq`), Privacy & Terms (`/privacy`, `/terms`)**.
- **Protected Owner Portal (`/admin`)**: Password-protected CMS backed by `data/restaurant-store.json` for updating menu items, prices, opening hours, booking capacity, verified reviews, offers, and managing incoming reservations, orders, and contact enquiries.
- **Local SEO**: Dynamic per-route titles/descriptions, Open Graph & Twitter metadata, canonical links, Schema.org `Restaurant` JSON-LD, `/sitemap.xml`, and `/robots.txt`.

## Updating Menus, Prices, Opening Hours & Photos

1. **Via the Owner Portal (`/admin`)**:
   - Navigate to `/admin`.
   - If `ADMIN_PASSCODE` is not set in your environment variables, create your initial password on first launch (8+ characters).
   - Edit **Profile & Hours**, **Menu**, or **Reviews, Offers & FAQ**, then click **Publish Site Changes**.
   - Changes persist in `data/restaurant-store.json` on the server.
2. **Via Source Defaults**:
   - Initial defaults live in `src/data/defaultStore.ts`.
   - Place custom photography in `src/assets/images/` and reference `/src/assets/images/<filename>`.

## Connecting External Services

Configure the following environment variables (see `.env.example`):

- `ADMIN_PASSCODE`: Recommended secret passcode for `/admin` (overrides first-run setup).
- `SESSION_SECRET`: Secret used to sign admin Bearer tokens.
- `APP_URL`: Public production URL used for canonical links and `/sitemap.xml`.
- `BOOKING_WEBHOOK_URL`, `ORDER_WEBHOOK_URL`, `CONTACT_WEBHOOK_URL`: Webhook endpoints (e.g., email relay, Make, Zapier, or POS middleware) to receive instant notifications on new bookings, cancellations, orders, and enquiries.
- **Third-Party Booking / Ordering Providers**: Switch Booking Mode or Ordering Mode in `/admin` to `External Provider` and paste your OpenTable, SevenRooms, Resy, Toast, or Square URL.
- **Online Payments**: Direct card collection is intentionally disabled by default so card data is never handled or stored on this server. To accept online payments, integrate Stripe Checkout or Square Checkout on the backend and redirect customers to the provider-hosted checkout session.

## Generating `public/sitemap.xml`

Run the root Node.js sitemap utility to scan all public routes defined in `src/App.tsx` (excluding `/admin`) and write `public/sitemap.xml`:

```bash
# Uses APP_URL from .env (or falls back to http://localhost:3000)
node generate-sitemap.js

# Or via npm script
npm run generate:sitemap

# Or pass an explicit production domain
node generate-sitemap.js --url=https://yourrestaurant.com
```

`npm run build` automatically executes `npm run generate:sitemap` before bundling so `dist/sitemap.xml` is always up to date.

## Development & Deployment

```bash
npm install
npm run dev              # Starts Express + Vite on port 3000
npm run generate:sitemap # Regenerates public/sitemap.xml from src/App.tsx
npm run lint             # TypeScript type-check
npm run build            # Generates sitemap + production bundle (dist/)
npm run start            # Production Express server
```

