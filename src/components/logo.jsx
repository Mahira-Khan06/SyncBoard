export function Logo({ size = 28 }) {
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
        <rect x="2" y="3" width="8" height="26" rx="3" fill="#C4A69B" />
        <rect x="12" y="3" width="8" height="17" rx="3" fill="#C26D53" />
        <rect x="22" y="3" width="8" height="22" rx="3" fill="#A3AE9A" />
      </svg>
      <span className="text-lg">SyncBoard</span>
    </span>
  );
}
