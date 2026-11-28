import { AlertIcon, RefreshIcon } from "./icons";

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function LoadError({ onRetry, what = "student profiles" }: { onRetry: () => void; what?: string }) {
  return (
    <EmptyState
      icon={<AlertIcon />}
      title={`Couldn't load ${what}`}
      action={
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          <RefreshIcon /> Try again
        </button>
      }
    >
      The server didn&apos;t respond. Check your connection and try again.
    </EmptyState>
  );
}

/** Shown while the free-tier backend cold-starts (can take up to a minute). */
export function SlowNotice({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p className="notice-line" role="status">
      <span className="spinner" style={{ width: 14, height: 14, borderWidth: 1.5 }} aria-hidden="true" />
      Waking up the server — the first load can take up to a minute.
    </p>
  );
}
