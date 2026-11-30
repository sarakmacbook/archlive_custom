export function Logo({ size = 34, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-[26%] ${className}`}
      style={{
        width: size,
        height: size,
        background: "linear-gradient(150deg, #0f4c73 0%, #0b3a5b 45%, #072a44 100%)",
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,.22), inset 0 -6px 14px rgba(0,0,0,.35), 0 8px 22px -12px rgba(8,47,73,.9)",
      }}
    >
      <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
        <defs>
          <linearGradient id="al-lens" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0" stopColor="#8beff8" />
            <stop offset="0.55" stopColor="#3fe0ea" />
            <stop offset="1" stopColor="#18c3d8" />
          </linearGradient>
        </defs>
        <path
          d="M18.6 13.4a11.9 11.9 0 1 1 0 21.2"
          fill="none"
          stroke="url(#al-lens)"
          strokeWidth="5.4"
          strokeLinecap="round"
        />
        <circle cx="17.4" cy="15.6" r="2.7" fill="#ffcf4d" />
      </svg>
    </span>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <Logo size={32} />
      <span className="leading-none">
        <span className="block text-[15px] font-semibold tracking-[-0.01em] text-fg">ArchLive</span>
        {!compact && (
          <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.24em] text-fg-dim">
            Camera Cloud
          </span>
        )}
      </span>
    </span>
  );
}
