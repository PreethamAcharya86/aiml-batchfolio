/**
 * Only http(s) and mailto links from student-provided data are rendered.
 * Anything else (javascript:, data:, malformed) is dropped.
 */
export function safeUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  // Same-origin asset paths (e.g. /assets/photo.webp), but not protocol-relative URLs.
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

/** Short, readable host + path for showing a link as text. */
export function displayUrl(href: string): string {
  try {
    const url = new URL(href);
    const path = url.pathname.replace(/\/+$/, "");
    return `${url.host.replace(/^www\./, "")}${path}`;
  } catch {
    return href;
  }
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Stable 1–5 tone for an initials avatar, so colours don't shuffle between renders. */
export function toneFor(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  return (Math.abs(hash) % 5) + 1;
}

export function relativeTime(iso: string | null): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const minutes = Math.round((Date.now() - then) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

/** Title-case names stored in lowercase (e.g. "deeksha") without touching initials like "UK". */
export function displayName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => (part === part.toLowerCase() ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(" ");
}

export function resumeFileName(student: { usn: string; fullName: string }): string {
  return `${student.usn}_${student.fullName.replace(/\s+/g, "_")}_Resume.pdf`;
}
