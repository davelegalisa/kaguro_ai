import Link from "next/link";
import Logo from "@/components/Logo";
import InstallAppButton from "@/components/InstallAppButton";

const FEATURES = [
  {
    title: "Lesson plans in the ILAW format",
    text: "Intentions, Learning Experiences, Assessing Learning, and Ways Forward — drafted from one learning competency.",
  },
  {
    title: "Quizzes and assessments",
    text: "Multiple choice, true or false, identification, matching, and essay items, with a separate answer key and TOS.",
  },
  {
    title: "PowerPoint slides",
    text: "Turn a learning competency into a ready-to-present deck with speaker notes.",
  },
  {
    title: "Localized in three languages",
    text: "Examples drawn from your own community, written in English, Filipino, or Waray.",
  },
];

const STEPS = [
  ["Type the competency", "Paste the MATATAG learning competency and pick the grade level and subject."],
  ["Let KaGuro draft it", "The AI writes the lesson plan, test, or slides in your chosen language."],
  ["Review, edit, export", "Check every item, fix what needs fixing, then download Word or PowerPoint."],
];

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Top bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <nav className="flex items-center gap-3">
          <Link href="/login" className="btn-ghost text-sm">Log in</Link>
          <Link href="/login?mode=signup" className="btn-primary">Sign up free</Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pb-16 pt-10 md:pt-16">
        <p className="mb-4 inline-block rounded-full bg-banig-light px-3 py-1 text-xs font-semibold text-tinta">
          For DepEd teachers · MATATAG Curriculum
        </p>
        <h1 className="max-w-3xl font-display text-4xl font-semibold leading-tight md:text-6xl">
          Less paperwork. <span className="text-pisara">More teaching.</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-tinta/70">
          KaGuro AI drafts lesson plans, quizzes, assessments, and slides from a single learning
          competency — with examples your learners recognize, in English, Filipino, or Waray.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/login?mode=signup" className="btn-primary px-6 py-3 text-base">Get started free</Link>
          <InstallAppButton className="btn-secondary px-6 py-3 text-base" />
          <a href="#how" className="btn-ghost px-4 py-3 text-base">See how it works</a>
        </div>
      </section>

      {/* Features */}
      <section className="bg-white py-16">
        <div className="mx-auto grid max-w-6xl gap-5 px-6 md:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-tinta/10 bg-papel p-5">
              <div className="mb-3 h-1.5 w-10 rounded-full bg-banig" />
              <h3 className="font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-tinta/70">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="font-display text-3xl font-semibold">How it works</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="card">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-pisara font-semibold text-white">
                {i + 1}
              </span>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-tinta/70">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Footer */}
      <footer className="border-t border-tinta/10 py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 text-sm text-tinta/60 md:flex-row md:justify-between">
          <p>KaGuro AI · Made in Samar for Filipino teachers.</p>
          <p>AI drafts, teachers decide. Always review generated content before classroom use.</p>
        </div>
      </footer>
    </div>
  );
}
