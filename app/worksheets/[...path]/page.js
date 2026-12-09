// Public worksheet folders and pages: /worksheets/grade-4/science/first-term/<worksheet>.
import { notFound } from "next/navigation";
import WorksheetsBrowser, { metadataFor, resolve } from "@/components/public/WorksheetsBrowser";
import { getPublicWorksheets } from "@/lib/publicWorksheets";
import { WORKSHEET_GRADES, WORKSHEET_TERMS, slug, subjectsFor } from "@/lib/worksheetFolders";

// Every grade, subject, and term folder is built ahead of time; single worksheet pages are built on first visit.
export async function generateStaticParams() {
  const out = [];
  for (const g of WORKSHEET_GRADES) {
    out.push({ path: [slug(g)] });
    for (const s of subjectsFor(g)) {
      out.push({ path: [slug(g), slug(s)] });
      for (const t of WORKSHEET_TERMS) out.push({ path: [slug(g), slug(s), slug(t)] });
    }
  }
  return out;
}

export async function generateMetadata({ params }) {
  const { path } = await params;
  const view = resolve(path, await getPublicWorksheets());
  return view ? metadataFor(view) : { title: "Page not found | KaGuro AI", robots: { index: false } };
}

export default async function WorksheetFolderPage({ params }) {
  const { path } = await params;
  const view = resolve(path, await getPublicWorksheets());
  if (!view) notFound();
  return <WorksheetsBrowser view={view} />;
}
