// The KaGuro AI logo: the "KG.ai" tile (public/logo.png) and the name in bold navy, with "AI" in flag red.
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
      className="shrink-0 rounded-[15%]"
    />
  );
}

// textClassName sets the size of the name and gapClassName the space after the tile (landing page header: bigger).
export default function Logo({ size = 36, showTagline = false, textClassName = "text-xl", gapClassName = "gap-2.5" }) {
  return (
    <span className={`inline-flex items-center ${gapClassName}`}>
      <LogoMark size={size} />
      <span className="leading-tight">
        <span className={`font-extrabold tracking-[-0.02em] text-tinta ${textClassName}`}>KaGuro <span className="text-gumamela">AI</span></span>
        {showTagline && (
          <span className="block text-xs text-tinta/60">Your partner in teaching</span>
        )}
      </span>
    </span>
  );
}
