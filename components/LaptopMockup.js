// The laptop picture on the landing page, drawn with HTML so it stays sharp at any size.
// Everything inside the screen is sized in cqw (percent of the screen's width), so it scales as one picture.
import Image from "next/image";
import {
  BellIcon,
  HomeIcon,
  LessonIcon,
  LibraryIcon,
  QuizIcon,
  SlidesIcon,
  UnpackIcon,
  UserIcon,
} from "@/components/Icons";

const MENU = [
  { label: "Home", Icon: HomeIcon, active: true },
  { label: "Lesson Plan", Icon: LessonIcon },
  { label: "Quiz & Assessment", Icon: QuizIcon },
  { label: "Slides", Icon: SlidesIcon },
  { label: "My Library", Icon: LibraryIcon },
];

const TOOLS = [
  { label: "Lesson Plan", Icon: LessonIcon, color: "text-pisara" },
  { label: "Quiz & Assessment", Icon: QuizIcon, color: "text-gumamela" },
  { label: "Slides", Icon: SlidesIcon, color: "text-banig-dark" },
  { label: "Unpack Competency", Icon: UnpackIcon, color: "text-pisara" },
];

const cq = (n) => `${n}cqw`;

export default function LaptopMockup({ className = "" }) {
  return (
    <div className={`select-none ${className}`} aria-hidden="true">
      {/* Screen and bezel */}
      <div
        className="relative mx-auto w-[86.5%] bg-[#1d1f24] shadow-[0_30px_60px_-20px_rgba(12,20,39,0.45)]"
        style={{ borderRadius: "2.2% 2.2% 0 0 / 3.6% 3.6% 0 0", padding: "2.1% 2% 2.9%" }}
      >
        <span className="absolute left-1/2 top-[0.9%] h-[0.8%] w-[0.8%] min-h-1 min-w-1 -translate-x-1/2 rounded-full bg-[#3a3d44]" />
        <div className="@container overflow-hidden rounded-[2px] bg-white" style={{ aspectRatio: "16 / 9.3" }}>
          <div className="flex h-full text-tinta">
            {/* Side menu */}
            <div className="h-full shrink-0 border-r border-tinta/8 bg-white" style={{ width: cq(27.5), padding: `${cq(3.4)} ${cq(1.8)}` }}>
              <div className="flex items-center" style={{ gap: cq(1.3), paddingLeft: cq(0.8) }}>
                <Image src="/logo.png" alt="" width={64} height={64} unoptimized className="shrink-0 rounded-[15%]" style={{ width: cq(4.6), height: cq(4.6) }} />
                <span className="font-extrabold tracking-[-0.02em]" style={{ fontSize: cq(2.55) }}>KaGuro <span className="text-gumamela">AI</span></span>
              </div>
              <div style={{ marginTop: cq(4.6) }}>
                {MENU.map(({ label, Icon, active }) => (
                  <div
                    key={label}
                    className={`flex items-center font-semibold ${active ? "bg-pisara-light text-pisara" : "text-tinta/85"}`}
                    style={{ gap: cq(1.5), padding: `${cq(1.25)} ${cq(1.4)}`, borderRadius: cq(0.9), fontSize: cq(1.8), marginBottom: cq(0.45) }}
                  >
                    <Icon size="1em" strokeWidth={2.2} className="shrink-0 scale-125" />
                    <span className="whitespace-nowrap">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Main area */}
            <div className="relative h-full flex-1 bg-papel" style={{ padding: `${cq(10.2)} ${cq(3.6)} ${cq(3)}` }}>
              <div className="absolute flex items-center" style={{ top: cq(3.6), right: cq(3), gap: cq(3) }}>
                <span className="flex" style={{ fontSize: cq(2.6) }}><BellIcon size="1em" strokeWidth={2} /></span>
                <span
                  className="flex items-center justify-center rounded-full bg-gradient-to-br from-[#c7d8f7] to-[#8fb0ea] text-white ring-2 ring-white"
                  style={{ width: cq(4.6), height: cq(4.6) }}
                >
                  <UserIcon size="62%" strokeWidth={2.4} />
                </span>
              </div>
              <p className="font-extrabold leading-tight tracking-[-0.02em]" style={{ fontSize: cq(4.2) }}>Create with KaGuro AI</p>
              <p className="text-tinta/65" style={{ fontSize: cq(1.85), marginTop: cq(0.7) }}>What do you want to make today?</p>
              <div className="grid grid-cols-2" style={{ gap: cq(1.9), marginTop: cq(2.4) }}>
                {TOOLS.map(({ label, Icon, color }) => (
                  <div
                    key={label}
                    className="flex flex-col items-center justify-center bg-white shadow-[0_1px_4px_rgba(12,20,39,0.08)]"
                    style={{ height: cq(12.8), borderRadius: cq(1.1), gap: cq(1.3) }}
                  >
                    <span className={`flex ${color}`} style={{ fontSize: cq(3.9) }}><Icon size="1em" strokeWidth={1.9} /></span>
                    <span className="font-bold" style={{ fontSize: cq(2.15) }}>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Base */}
      <div
        className="relative bg-gradient-to-b from-[#e4e6ea] via-[#b9bcc2] to-[#7d8087]"
        style={{ height: 0, paddingBottom: "3.1%", borderRadius: "0 0 14px 14px" }}
      >
        <span className="absolute left-1/2 top-0 h-[38%] w-[16%] -translate-x-1/2 rounded-b-[6px] bg-[#9fa2a8]" />
      </div>
    </div>
  );
}
