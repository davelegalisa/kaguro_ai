// The site's public address, for links in the sitemap and for search engines.
// Set NEXT_PUBLIC_SITE_URL in Vercel if you use your own domain; otherwise Vercel's address is used.
export function siteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}
