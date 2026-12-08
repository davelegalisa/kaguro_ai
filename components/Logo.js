// The KaGuro AI logo: "KG.ai" on dark blue (public/logo.png).
import Image from "next/image";

export function LogoMark({ size = 36 }) {
  return (
    <Image
      src="/logo.png"
      alt=""
      width={size}
      height={size}
      priority
      unoptimized
      className="shrink-0 rounded-[22%]"
    />
  );
}

export default function Logo({ size = 36, showTagline = false }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="leading-tight">
        <span className="font-display text-xl font-semibold text-tinta">
          Ka<span className="text-pisara">Guro</span> <span className="text-gumamela">AI</span>
        </span>
        {showTagline && (
          <span className="block text-xs text-tinta/60">Your partner in teaching</span>
        )}
      </span>
    </span>
  );
}
