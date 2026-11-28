"use client";

import { useEffect, useState } from "react";
import Dialog from "./Dialog";
import { DownloadIcon, ExternalIcon, XIcon } from "./icons";
import { displayName, resumeFileName, safeUrl } from "../lib/format";

export type ResumeTarget = { usn: string; fullName: string; resumeUrl: string | null };

/** Opens the file via a temporary anchor; the browser downloads or opens it depending on storage headers. */
export function downloadResume(student: ResumeTarget) {
  const url = safeUrl(student.resumeUrl);
  if (!url) return;
  const a = document.createElement("a");
  a.href = url;
  a.download = resumeFileName(student);
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const check = () =>
      setMobile(window.innerWidth <= 768 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return mobile;
}

export default function ResumeViewer({ student, onClose }: { student: ResumeTarget | null; onClose: () => void }) {
  const isMobile = useIsMobile();
  const [loaded, setLoaded] = useState(false);
  // Mobile browsers often can't render PDFs inline; Google's viewer is the fallback.
  const [mode, setMode] = useState<"direct" | "google">("direct");
  const url = safeUrl(student?.resumeUrl);

  useEffect(() => {
    setLoaded(false);
    if (!student) return;
    // Never leave the spinner up forever; some viewers don't fire onLoad.
    const timer = setTimeout(() => setLoaded(true), 3500);
    return () => clearTimeout(timer);
  }, [student, mode]);

  useEffect(() => {
    if (!student) setMode("direct");
  }, [student]);

  const isLocal = Boolean(url && /localhost|127\.0\.0\.1/.test(url));
  const src = !url
    ? ""
    : isMobile && mode === "google" && !isLocal
      ? `https://docs.google.com/viewer?url=${encodeURIComponent(url)}&embedded=true`
      : `${url}#toolbar=${isMobile ? 0 : 1}&navpanes=0&view=FitH`;
  const name = student ? displayName(student.fullName) : "";

  return (
    <Dialog open={Boolean(student && url)} onClose={onClose} labelledBy="viewer-title" className="dialog-viewer" hideClose>
      {student && url && (
        <>
          <div className="viewer-head">
            <div className="viewer-title">
              <strong id="viewer-title">{name}</strong>
              <span className="mono">{student.usn} · Resume</span>
            </div>
            <div className="viewer-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => downloadResume(student)}>
                <DownloadIcon /> <span className="btn-label">Download</span>
              </button>
              <a className="icon-btn" href={url} target="_blank" rel="noopener noreferrer" aria-label="Open in new tab" title="Open in new tab">
                <ExternalIcon />
              </a>
              <button type="button" className="icon-btn" onClick={onClose} aria-label="Close viewer">
                <XIcon />
              </button>
            </div>
          </div>
          {isMobile && !isLocal && (
            <div className="viewer-mobile-bar">
              <span style={{ color: "var(--text-3)" }}>Preview not loading?</span>
              <button type="button" onClick={() => setMode(mode === "direct" ? "google" : "direct")}>
                {mode === "direct" ? "Use Google viewer" : "Use direct PDF"}
              </button>
            </div>
          )}
          <div className="viewer-body">
            <iframe key={src} src={src} title={`Resume of ${name}`} onLoad={() => setLoaded(true)} allow="fullscreen" />
            {!loaded && (
              <div className="viewer-loading">
                <span className="spinner" aria-hidden="true" />
                <span>Loading preview…</span>
                <a href={url} target="_blank" rel="noopener noreferrer">Open the PDF directly</a>
              </div>
            )}
          </div>
        </>
      )}
    </Dialog>
  );
}
