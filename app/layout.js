import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/fraunces";
import "./globals.css";

export const metadata = {
  title: "KaGuro AI — AI Learning Assistant for Filipino Teachers",
  description:
    "Generate MATATAG-aligned lesson plans, quizzes, assessments, and PowerPoint slides with localized examples in English, Filipino, and Waray.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
