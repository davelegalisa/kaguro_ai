// robots.txt: search engines may list the public pages, but not the teachers' dashboard.
import { siteUrl } from "@/lib/site";

export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/dashboard", "/api/", "/login", "/delete-account"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
