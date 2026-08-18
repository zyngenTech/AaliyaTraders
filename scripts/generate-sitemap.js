// Regenerates public/sitemap.xml: a fixed set of static pages, plus one
// <url> entry per active product, pulled live from Firestore.
//
// Run this BEFORE `ng build` (see the "generate:sitemap" + "build" scripts
// in package.json) so the freshly generated file gets copied into
// dist/aaliya-traders/browser/sitemap.xml by Angular's `public` assets glob.
//
// Uses Firestore's public REST API — no service account / firebase-admin
// needed, because `products` with `active == true` are already readable by
// anyone per firestore.rules. Requires Node 18+ (built-in fetch).
//
// Must use the `:runQuery` endpoint with an explicit `active == true`
// filter, NOT the plain `documents.list` endpoint. Firestore's rules
// engine can only prove a read is safe when the query itself carries the
// filter it needs to check (same reason the `admins` collection's list
// rule needs its own workaround in firestore.rules) — an unfiltered
// documents.list call over `products` can't be proven safe for every
// possible result (inactive products included) and is rejected outright
// with 403 PERMISSION_DENIED, even though the individual active documents
// are readable.

const fs = require('fs');
const path = require('path');

const SITE_URL = 'https://aaliyatraders.in';
const PROJECT_ID = 'aaliyatradersshop';
const OUTPUT_PATH = path.join(__dirname, '..', 'public', 'sitemap.xml');

const STATIC_PAGES = [
  { loc: '/', changefreq: 'daily', priority: '1.0' },
  { loc: '/products', changefreq: 'daily', priority: '0.9' },
  { loc: '/about', changefreq: 'monthly', priority: '0.5' },
  { loc: '/contact', changefreq: 'monthly', priority: '0.5' },
  { loc: '/privacy', changefreq: 'yearly', priority: '0.2' },
];

async function fetchActiveProductIds() {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents:runQuery`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'products' }],
        where: { fieldFilter: { field: { fieldPath: 'active' }, op: 'EQUAL', value: { booleanValue: true } } },
        limit: 300,
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`Firestore REST call failed: ${res.status} ${res.statusText}`);
  }
  const results = await res.json();

  return results
    .filter((r) => r.document)
    .map((r) => {
      // Document name looks like:
      // projects/{proj}/databases/(default)/documents/products/{id}
      const parts = r.document.name.split('/');
      return parts[parts.length - 1];
    });
}

function xmlUrl({ loc, changefreq, priority }) {
  return `  <url>\n    <loc>${SITE_URL}${loc}</loc>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
}

async function main() {
  console.log('[generate-sitemap] Fetching active products from Firestore...');
  let productIds = [];
  try {
    productIds = await fetchActiveProductIds();
    console.log(`[generate-sitemap] Found ${productIds.length} active product(s).`);
  } catch (error) {
    // Never fail the build over this — fall back to the static pages only.
    console.error('[generate-sitemap] Could not fetch products, using static pages only:', error.message);
  }

  const productUrls = productIds.map((id) =>
    xmlUrl({ loc: `/product/${id}`, changefreq: 'weekly', priority: '0.7' }),
  );

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    [...STATIC_PAGES.map(xmlUrl), ...productUrls].join('\n') +
    `\n</urlset>\n`;

  fs.writeFileSync(OUTPUT_PATH, xml, 'utf8');
  console.log(`[generate-sitemap] Wrote ${OUTPUT_PATH} (${STATIC_PAGES.length + productUrls.length} URLs).`);
}

main();
