/**
 * Batchfolio mark: a lowercase "b" with a node dot (the "AI" in AIML).
 * Drawn with theme tokens, so it follows light and dark mode.
 * The static favicon copy lives in app/icon.svg; keep the two in sync.
 */
export default function Logo({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      focusable="false"
      style={{ display: "block", flexShrink: 0 }}
    >
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <rect x="8.5" y="7" width="3.4" height="18" rx="1.7" fill="var(--accent-contrast)" />
      <circle cx="16.6" cy="19.2" r="4.6" fill="none" stroke="var(--accent-contrast)" strokeWidth="3.4" />
      <circle cx="22.6" cy="9.4" r="2.1" fill="var(--accent-contrast)" />
    </svg>
  );
}
