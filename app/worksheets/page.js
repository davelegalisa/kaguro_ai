// Public worksheet library: all grade levels. Anyone can browse; downloading needs an account.
import WorksheetsBrowser, { metadataFor, resolve } from "@/components/public/WorksheetsBrowser";
import { getPublicWorksheets } from "@/lib/publicWorksheets";

export async function generateMetadata() {
  return metadataFor(resolve([], await getPublicWorksheets()));
}

export default async function WorksheetsPage() {
  return <WorksheetsBrowser view={resolve([], await getPublicWorksheets())} />;
}
