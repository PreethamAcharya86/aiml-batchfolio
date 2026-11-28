"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import Avatar from "../components/Avatar";
import ResumeViewer, { downloadResume } from "../components/ResumeViewer";
import { EmptyState, LoadError, SlowNotice } from "../components/States";
import { useAuth } from "../components/AuthProvider";
import { DownloadIcon, EyeIcon, FileIcon, SearchIcon, XIcon } from "../components/icons";
import { displayName } from "../lib/format";
import { useStudents } from "../lib/useStudents";
import type { Student } from "../lib/types";

function RowSkeleton() {
  return (
    <li className="doc-row" aria-hidden="true">
      <div className="doc-who">
        <span className="skeleton" style={{ width: 36, height: 36, borderRadius: "50%" }} />
        <div style={{ flex: 1 }}>
          <div className="skeleton" style={{ width: 160, maxWidth: "70%", height: 12 }} />
          <div className="skeleton" style={{ width: 90, height: 10, marginTop: 6 }} />
        </div>
      </div>
      <span className="doc-status skeleton" style={{ width: 80, height: 10 }} />
      <span className="skeleton" style={{ width: 120, height: 30 }} />
    </li>
  );
}

export default function ResumeVault() {
  const { students, status, slow, retry } = useStudents();
  const { user, openLogin, openEditProfile } = useAuth();
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"with" | "all">("with");
  const [viewing, setViewing] = useState<Student | null>(null);
  const q = useDeferredValue(query.trim().toLowerCase());

  const withResume = useMemo(() => students.filter((s) => s.resumeUrl), [students]);
  const rows = useMemo(() => {
    const pool = mode === "with" ? withResume : students;
    return pool
      .filter((s) => !q || s.fullName.toLowerCase().includes(q) || s.usn.toLowerCase().includes(q))
      .sort((a, b) => a.usn.localeCompare(b.usn, undefined, { numeric: true }));
  }, [mode, withResume, students, q]);

  return (
    <div className="container page-enter">
      <header className="page-header" style={{ paddingBottom: 12 }}>
        <p className="eyebrow">Resume vault</p>
        <h1>Resumes</h1>
        <p>
          Resumes uploaded by students of the Class of 2024–2028. Preview in the browser or download the PDF.
        </p>
      </header>

      <div className="toolbar">
        <div className="search" role="search">
          <SearchIcon />
          <label htmlFor="resume-search" className="sr-only">Search resumes</label>
          <input
            id="resume-search"
            className="input"
            type="search"
            placeholder="Search by student name or USN…"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <span className="search-end">
              <button type="button" className="icon-btn" onClick={() => setQuery("")} aria-label="Clear search">
                <XIcon />
              </button>
            </span>
          )}
        </div>
        <div className="toolbar-row">
          <div className="segmented" role="group" aria-label="Show">
            <button type="button" aria-pressed={mode === "with"} onClick={() => setMode("with")}>
              With resume{status === "ready" ? ` · ${withResume.length}` : ""}
            </button>
            <button type="button" aria-pressed={mode === "all"} onClick={() => setMode("all")}>
              All students{status === "ready" ? ` · ${students.length}` : ""}
            </button>
          </div>
          {user ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={openEditProfile}>
              Upload or update your resume
            </button>
          ) : (
            <button type="button" className="btn btn-ghost btn-sm" onClick={openLogin}>
              Student? Log in to upload yours
            </button>
          )}
        </div>
      </div>

      {status === "error" ? (
        <LoadError onRetry={retry} what="resumes" />
      ) : status === "ready" && rows.length === 0 ? (
        <EmptyState
          icon={<FileIcon />}
          title={q ? "No matching students" : "No resumes yet"}
          action={q && <button type="button" className="btn btn-secondary" onClick={() => setQuery("")}>Clear search</button>}
        >
          {q
            ? `Nothing found for “${query.trim()}”${mode === "with" ? " among students with a resume" : ""}.`
            : "Students can upload a PDF resume from their profile editor."}
        </EmptyState>
      ) : (
        <>
          <ul className="card doc-list">
            <li className="doc-row doc-row-head" aria-hidden="true">
              <span>Student</span>
              <span>Status</span>
              <span style={{ textAlign: "right" }}>Actions</span>
            </li>
            {status === "loading"
              ? Array.from({ length: 6 }, (_, i) => <RowSkeleton key={i} />)
              : rows.map((s) => {
                  const name = displayName(s.fullName);
                  return (
                    <li key={s.usn} className="doc-row">
                      <div className="doc-who">
                        <Avatar name={name} src={s.photo} size={36} decorative />
                        <Link href={`/students/${s.usn}`}>
                          <strong>{name}</strong>
                          <span className="mono">{s.usn}</span>
                        </Link>
                      </div>
                      <span className={`doc-status status ${s.resumeUrl ? "status-ok" : "status-muted"}`}>
                        {s.resumeUrl ? "PDF available" : "Not uploaded"}
                      </span>
                      <div className="doc-actions">
                        {s.resumeUrl ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setViewing(s)}
                              aria-label={`Preview resume of ${name}`}
                            >
                              <EyeIcon /> <span className="btn-label">Preview</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => downloadResume(s)}
                              aria-label={`Download resume of ${name}`}
                            >
                              <DownloadIcon /> <span className="btn-label">Download</span>
                            </button>
                          </>
                        ) : (
                          <Link href={`/students/${s.usn}`} className="btn btn-ghost btn-sm">
                            Profile
                          </Link>
                        )}
                      </div>
                    </li>
                  );
                })}
          </ul>
          <SlowNotice show={slow} />
        </>
      )}

      <ResumeViewer student={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
