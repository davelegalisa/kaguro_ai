import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/fraunces";
import "./globals.css";
import SiteCredit from "@/components/CreditLine";

export const metadata = {
  title: "KaGuro AI — AI Learning Assistant for Filipino Teachers",
  description:
    "Generate MATATAG-aligned lesson plans, quizzes, assessments, and PowerPoint slides with localized examples in English, Filipino, and Waray.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <div className="flex-1">{children}</div>
        <SiteCredit />
      </body>
    </html>
  );
}