import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import SiteCredit from "@/components/CreditLine";
import RegisterServiceWorker from "@/components/RegisterServiceWorker";
import { siteUrl } from "@/lib/site";

export const metadata = {
  metadataBase: new URL(siteUrl()),
  title: "KaGuro AI — AI Learning Assistant for Filipino Teachers",
  description:
    "Generate MATATAG-aligned lesson plans, quizzes, assessments, and PowerPoint slides with localized examples in English and Filipino.",
  applicationName: "KaGuro AI",
  appleWebApp: { capable: true, title: "KaGuro AI", statusBarStyle: "default" },
};

// The color of the phone's status bar when KaGuro AI is installed.
export const viewport = {
  themeColor: "#0038a8",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <div className="flex-1">{children}</div>
        <SiteCredit />
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
