import Link from "next/link";
import Logo from "@/components/Logo";
import InstallAppButton from "@/components/InstallAppButton";
import LaptopMockup from "@/components/LaptopMockup";
import { CREDIT } from "@/lib/credit";
import { ArrowRightIcon, LanguagesIcon, LessonIcon, PresentationIcon, QuizIcon } from "@/components/Icons";

const NAV = [
  { href: "#top", label: "Home", active: true },
  { href: "#features", label: "Features" },
  { href: "#how", label: "How It Works" },
  { href: "/worksheets", label: "Worksheets" },
  { href: "#about", label: "About" },
];

// Each feature's icon tile takes one of the flag's colors.
const TILE = {
  blue: "bg-pisara-light text-pisara",
  red: "bg-gumamela-light text-gumamela",
  yellow: "bg-banig-light text-banig-dark",
};

const FEATURES = [
  {
    Icon: LessonIcon,
    tile: TILE.blue,
    title: "Lesson plans in the ILAW format",
    text: "Intentions, Learning Experiences, Assessing Learning, and Ways Forward.",
  },
  {
    Icon: QuizIcon,
    tile: TILE.red,
    title: "Quizzes and assessments",
    text: "Multiple choice, true or false, identification, matching, and essay items with answer key and TOS.",
  },
  {
    Icon: PresentationIcon,
    tile: TILE.yellow,
    title: "PowerPoint slides",
    text: "Turn a learning competency into a ready-to-present deck with speaker notes.",
  },
  {
    Icon: LanguagesIcon,
    tile: TILE.blue,
    title: "Localized in two languages",
    text: "Examples drawn from your own community, written in English or Filipino.",
  },
];

const STEPS = [
  ["Type the competency", "Paste the MATATAG learning competency and pick the grade level and subject."],
  ["Let KaGuro draft it", "The AI writes the lesson plan, test, or slides in your chosen language."],
  ["Review, edit, export", "Check every item, fix what needs fixing, then download Word or PowerPoint."],
];

const WRAP = "mx-auto w-full max-w-[1480px] px-5 sm:px-8 xl:px-6";
const FLAG_BANDS = "linear-gradient(180deg, var(--color-pisara) 0 50%, var(--color-gumamela) 50% 100%)";

export default function LandingPage() {
  return (
    <div id="top" className="min-h-screen bg-white">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-tinta/15 bg-white/95 backdrop-blur">
        <div className={`${WRAP} flex h-[68px] items-center gap-3 lg:h-[76px]`}>
          <Link href="/" className="shrink-0" aria-label="KaGuro AI home">
            <span className="lg:hidden"><Logo size={38} textClassName="text-[21px]" gapClassName="gap-3" /></span>
            <span className="hidden lg:inline"><Logo size={54} textClassName="text-[30px] font-bold" gapClassName="gap-7" /></span>
          </Link>
          <span className="mx-8 hidden h-11 w-px bg-tinta/15 lg:block" />
          <nav className="hidden items-center gap-10 lg:flex xl:gap-12">
            {NAV.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className={`relative py-6 text-[17px] font-semibold transition ${
                  item.active
                    ? "text-pisara after:absolute after:-inset-x-2 after:bottom-[10px] after:h-[3px] after:bg-pisara"
                    : "text-tinta hover:text-pisara"
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <Link href="/login" className="btn-secondary h-10 px-3.5 text-sm sm:h-11 sm:px-6 sm:text-[17px]">Log in</Link>
            <Link href="/login?mode=signup" className="btn-primary h-10 px-3.5 text-sm sm:h-11 sm:px-7 sm:text-[17px]">
              <span>Sign up<span className="hidden sm:inline"> free</span></span>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          {/* Blue-over-red shape behind the laptop, like the flag's two bands */}
          <div
            className="absolute bottom-[5%] right-0 top-0 hidden w-[27%] lg:block"
            style={{ clipPath: "polygon(0 0, 100% 0, 100% 68%, 74% 100%, 0 100%)", background: FLAG_BANDS }}
          />
          <div className={`${WRAP} relative grid items-center gap-10 pb-12 pt-9 lg:grid-cols-[1.1fr_1fr] lg:gap-4 lg:pb-10 lg:pt-10`}>
            <div className="lg:pl-1">
              <span className="inline-block bg-pisara-light px-3.5 py-1 text-sm font-bold leading-6 tracking-wide text-pisara sm:text-[17px]">
                AI FOR TEACHERS
              </span>
              <h1 className="mt-3 text-[clamp(2.4rem,11vw,2.75rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-tinta sm:text-6xl lg:text-[clamp(3.4rem,4.6vw,4.6rem)] lg:leading-[0.98]">
                Less paperwork.
                <br />
                More <span className="text-pisara">teaching.</span>
              </h1>
              <p className="mt-5 max-w-[670px] text-lg leading-[1.45] text-tinta/75 sm:text-[21px]">
                KaGuro AI drafts lesson plans, quizzes, assessments, and slides from a single learning
                competency — with examples your learners recognize, in English or Filipino.
              </p>
              <div className="mt-8 flex flex-wrap gap-4 sm:gap-8">
                <Link href="/login?mode=signup" className="btn-primary h-14 w-full px-9 text-lg sm:w-auto sm:text-xl">
                  Get started free <ArrowRightIcon size={22} strokeWidth={2.4} />
                </Link>
                <InstallAppButton className="btn-secondary h-14 w-full gap-3 px-7 text-lg sm:w-auto sm:text-xl" />
              </div>
            </div>

            {/* Laptop picture (with the blue shape behind it on phones) */}
            <div className="relative">
              <div
                className="absolute -right-5 -top-6 h-[78%] w-[42%] sm:-right-8 lg:hidden"
                style={{ clipPath: "polygon(0 0, 100% 0, 100% 68%, 74% 100%, 0 100%)", background: FLAG_BANDS }}
              />
              <LaptopMockup className="relative mx-auto w-full max-w-[700px] lg:ml-auto lg:mr-0 xl:mr-[-1%]" />
            </div>
          </div>
        </section>

        {/* Key features */}
        <section id="features" className="scroll-mt-20 bg-papel">
          <div className={`${WRAP} grid gap-8 py-10 lg:grid-cols-[auto_1fr] lg:gap-0 lg:py-7`}>
            <h2 className="flex items-center border-b border-tinta/15 pb-6 text-[36px] font-extrabold leading-[1.08] tracking-[-0.03em] lg:border-b-0 lg:border-r lg:py-4 lg:pb-4 lg:pr-9 lg:text-[42px] xl:pr-11">
              <span>
                Key <br className="hidden lg:block" />
                Features
              </span>
            </h2>
            <div className="grid gap-8 sm:grid-cols-2 lg:pl-9 xl:grid-cols-4 xl:gap-6 xl:pl-11">
              {FEATURES.map(({ Icon, tile, title, text }) => (
                <div key={title} className="flex gap-4 xl:gap-5">
                  <span className={`flex h-[58px] w-[58px] shrink-0 items-center justify-center ${tile}`}>
                    <Icon size={32} strokeWidth={1.8} />
                  </span>
                  <div>
                    <h3 className="text-[19px] font-bold leading-[1.25] tracking-[-0.01em]">{title}</h3>
                    <p className="mt-2.5 text-[15px] leading-[1.4] text-tinta/70">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-20">
          <div className={`${WRAP} grid gap-8 py-8 lg:grid-cols-[280px_1fr] lg:items-center lg:gap-10 2xl:grid-cols-[325px_1fr] 2xl:gap-16`}>
            <h2 className="flex h-[88px] items-center justify-center bg-pisara px-6 text-[34px] font-extrabold tracking-[-0.03em] text-white lg:h-[102px] lg:text-[36px] 2xl:text-[40px]">
              How It Works
            </h2>
            <ol className="grid gap-6 md:grid-cols-3 md:gap-0">
              {STEPS.map(([title, text], i) => (
                <li
                  key={title}
                  className={`flex gap-5 2xl:gap-7 ${i > 0 ? "border-t border-tinta/15 pt-6 md:border-l md:border-t-0 md:pl-7 2xl:pl-11" : ""} md:py-1 md:pr-6 2xl:pr-8`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-banig text-xl font-bold text-tinta">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-[19px] font-bold tracking-[-0.01em]">{title}</h3>
                    <p className="mt-1.5 text-[15px] leading-[1.4] text-tinta/70">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="about" className={`${WRAP} scroll-mt-20`}>
        <div className="flex flex-col gap-3 border-t border-tinta/20 py-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-1">
            <span className="text-xl font-extrabold tracking-[-0.02em]">KaGuro <span className="text-gumamela">AI</span></span>
            <span className="hidden h-8 w-px bg-tinta/25 md:block" />
            <span className="text-tinta/80">Made in Samar for Filipino teachers.</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-tinta/80">
            <Link href="/privacy" className="text-sm text-tinta/60 hover:text-pisara">Privacy</Link>
            <span>{CREDIT}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
