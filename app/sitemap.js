// sitemap.xml: tells search engines about the home page and every public worksheet page.
import { getPublicWorksheets } from "@/lib/publicWorksheets";
import { publicPath } from "@/lib/worksheetPaths";
import { siteUrl } from "@/lib/site";

export default async function sitemap() {
  const site = siteUrl();
  const all = await getPublicWorksheets();
  const latest = (rows) => new Date(Math.max(...rows.map((r) => Date.parse(r.created_at) || 0)));
  const urls = [
    { url: `${site}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${site}/worksheets`, changeFrequency: "daily", priority: 0.9, ...(all.length ? { lastModified: latest(all) } : {}) },
  ];
  const seen = new Set();
  const add = (path, rows, priority) => {
    if (seen.has(path) || !rows.length) return;
    seen.add(path);
    urls.push({ url: `${site}${path}`, lastModified: latest(rows), changeFrequency: "weekly", priority });
  };
  for (const ws of all) {
    const inGrade = all.filter((x) => x.grade_level === ws.grade_level);
    const inSubject = inGrade.filter((x) => x.subject === ws.subject);
    const inTerm = inSubject.filter((x) => x.term === ws.term);
    add(publicPath(ws.grade_level), inGrade, 0.8);
    add(publicPath(ws.grade_level, ws.subject), inSubject, 0.7);
    add(publicPath(ws.grade_level, ws.subject, ws.term), inTerm, 0.7);
    add(publicPath(ws.grade_level, ws.subject, ws.term, ws), [ws], 0.6);
  }
  return urls;
}
