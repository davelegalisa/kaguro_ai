// Public privacy policy. App stores require a link to one.
// This is a plain-language starting template: read it, correct anything that does not match
// how you run KaGuro AI, and update the effective date whenever you change it.
import Link from "next/link";
import Logo from "@/components/Logo";
import { SUPPORT_EMAIL } from "@/lib/support";

export const metadata = { title: "Privacy Policy · KaGuro AI" };

const SECTIONS = [
  {
    title: "What we collect",
    items: [
      "Your name, email address, and password (the password is stored securely by our login provider; we never see it).",
      "School details you choose to enter: school, school head, schools division, and region.",
      "What you type into the generator, such as grade level, subject, and learning competency.",
      "The lesson plans, tests, slides, and item analysis reports you save. Item analysis reports hold only class totals (how many learners got each item right), not learners' names or individual scores.",
      "Class lists you keep in My Classes: learners' names, sex, LRN, and age, with the scores, attendance, and core values ratings you record. Only your account can see a class you make.",
      "A count of how many resources you generate each month, to apply your plan's limit.",
      "Reports you send with the Report a problem button, including the result you reported.",
    ],
  },
  {
    title: "What we ask you not to enter",
    items: [
      "Learners' names or other personal information in the generator (the AI tools). Keep class lists and grades in My Classes only; that part is never sent to an AI service.",
      "Photos of learners or sensitive details about them, such as health or family matters. KaGuro AI does not need them anywhere.",
    ],
  },
  {
    title: "How we use it",
    items: [
      "To let you log in and keep your saved work.",
      "To generate the lesson plans, tests, and slides you ask for.",
      "To print your school details on the Word files you download.",
      "To make the class records, SF2 attendance reports, and SF9 report cards you download from My Classes.",
      "To apply monthly limits and keep the service running fairly.",
      "To review reported results and improve KaGuro AI's instructions and safety.",
      "We do not sell your data and we do not show ads.",
    ],
  },
  {
    title: "Services that process your data for us",
    items: [
      "Supabase stores your account, profile, saved resources, and My Classes data. My Classes data is never sent to an AI service.",
      "An AI service receives what you type into the generator and writes the resource: Google's Gemini API, Groq (which runs open AI models), OpenRouter (which passes the request to the company running the chosen model, by default Google's free Gemma model), or Z.ai, which runs its own GLM models. On free tiers, Google and other model providers may use those prompts and responses to improve their products.",
      "Vercel hosts the website.",
    ],
  },
  {
    title: "How long we keep it",
    items: [
      "We keep your account and saved resources until you delete them or ask us to delete your account.",
      "A class and everything in it is kept until you delete the class or your account.",
    ],
  },
  {
    title: "Your choices and rights",
    items: [
      "You can edit your school details and delete saved resources at any time inside the app.",
      "You can edit or remove learners, and delete whole classes, at any time in My Classes.",
      "If you keep learners' information in My Classes, follow your school's and DepEd's data privacy rules for learner records.",
      "You can ask us to delete your whole account on the Delete your account page.",
      "You may ask to access or correct your personal data, in line with the Data Privacy Act of 2012 (Republic Act No. 10173).",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Link href="/"><Logo /></Link>
      <h1 className="mt-10 font-display text-3xl font-semibold">Privacy Policy</h1>
      <p className="mt-2 text-sm text-tinta/60">Effective 7 December 2026</p>
      <p className="mt-4 text-tinta/70">
        KaGuro AI is an AI learning assistant for Filipino teachers. This page explains what information the app
        collects, why, and what you can do about it.
      </p>

      {SECTIONS.map((section) => (
        <section key={section.title} className="mt-8">
          <h2 className="font-semibold">{section.title}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-tinta/80">
            {section.items.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>
      ))}

      <section className="mt-8">
        <h2 className="font-semibold">Contact</h2>
        <p className="mt-2 text-sm text-tinta/80">
          Questions about your data: {SUPPORT_EMAIL || "(support email not set yet)"}. To delete your account, see{" "}
          <Link href="/delete-account" className="font-semibold text-pisara">Delete your account</Link>.
        </p>
      </section>
    </div>
  );
}
