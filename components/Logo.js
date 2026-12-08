// The KaGuro AI logo: an open book (the lesson) under a gold sun (the spark of an idea).
export function LogoMark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#1f5f4a" />
      <path d="M11 16.5c4.5-1.8 9-1.3 13 1.3v17.4c-4-2.6-8.5-3.1-13-1.3z" fill="#fbf8f1" />
      <path d="M37 16.5c-4.5-1.8-9-1.3-13 1.3v17.4c4-2.6 8.5-3.1 13-1.3z" fill="#e6f0ec" />
      <circle cx="36" cy="11.5" r="4.5" fill="#e8a33d" />
    </svg>
  );
}

export default function Logo({ size = 36, showTagline = false }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="leading-tight">
        <span className="font-display text-xl font-semibold text-tinta">
          Ka<span className="text-pisara">Guro</span> <span className="text-banig">AI</span>
        </span>
        {showTagline && (
          <span className="block text-xs text-tinta/60">Your partner in teaching</span>
        )}
      </span>
    </span>
  );
}
