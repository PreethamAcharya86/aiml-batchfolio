"use client";

import { useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import StudentCard, { StudentCardSkeleton, StudentGrid } from "../components/StudentCard";
import { EmptyState, LoadError, SlowNotice } from "../components/States";
import { FilterIcon, SearchIcon, XIcon } from "../components/icons";
import SkillRail from "./SkillRail";
import { useStudents } from "../lib/useStudents";
import { useStuck } from "./useStuck";
import type { Student } from "../lib/types";

const TOP_SKILLS = 10;

function matches(student: Student, query: string) {
  if (!query) return true;
  return (
    student.fullName.toLowerCase().includes(query) ||
    student.usn.toLowerCase().includes(query) ||
    student.skills.some((skill) => skill.toLowerCase().includes(query)) ||
    student.bio.toLowerCase().includes(query)
  );
}

/** Most common skills across the batch, counted case-insensitively. */
function popularSkills(students: Student[]) {
  const counts = new Map<string, { label: string; count: number }>();
  for (const s of students) {
    for (const skill of new Set(s.skills.map((k) => k.trim()).filter(Boolean))) {
      const key = skill.toLowerCase();
      const entry = counts.get(key);
      if (entry) entry.count += 1;
      else counts.set(key, { label: skill, count: 1 });
    }
  }
  return [...counts.entries()]
    .filter(([, v]) => v.count > 1 || counts.size <= TOP_SKILLS)
    .sort((a, b) => b[1].count - a[1].count || a[1].label.localeCompare(b[1].label))
    .slice(0, TOP_SKILLS)
    .map(([key, v]) => ({ key, ...v }));
}

export default function StudentDirectory() {
  const params = useSearchParams();
  const { students, status, slow, retry } = useStudents();
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const [skills, setSkills] = useState<string[]>([]);
  const [resumeOnly, setResumeOnly] = useState(false);
  const [sort, setSort] = useState<"usn" | "name">("usn");
  const inputRef = useRef<HTMLInputElement>(null);
  // Once scrolled past, the finder shrinks to a slim bar; filters open on demand.
  const { sentinelRef, stuck } = useStuck();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  // Keep ?q= in the URL so searches can be shared, without a navigation per keystroke.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (query.trim()) url.searchParams.set("q", query.trim());
    else url.searchParams.delete("q");
    window.history.replaceState(window.history.state, "", url);
  }, [query]);

  // "/" focuses search; typing anywhere on the page starts a search (existing behaviour).
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target instanceof Element ? event.target : null;
      if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
      if (target?.closest("input, textarea, select, [contenteditable='true'], dialog, button, a")) return;
      if (document.querySelector("dialog[open]")) return;
      if (event.key === "/") {
        event.preventDefault();
        inputRef.current?.focus();
        return;
      }
      if (event.key.length === 1 && event.key !== " " && /\S/.test(event.key)) {
        event.preventDefault();
        setQuery((q) => q + event.key);
        inputRef.current?.focus({ preventScroll: true });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const skillOptions = useMemo(() => popularSkills(students), [students]);

  const results = useMemo(() => {
    const list = students.filter(
      (s) =>
        matches(s, deferredQuery) &&
        (!resumeOnly || s.resumeUrl) &&
        skills.every((k) => s.skills.some((x) => x.trim().toLowerCase() === k)),
    );
    return sort === "name"
      ? list.sort((a, b) => a.fullName.localeCompare(b.fullName))
      : list.sort((a, b) => a.usn.localeCompare(b.usn, undefined, { numeric: true }));
  }, [students, deferredQuery, resumeOnly, skills, sort]);

  useEffect(() => {
    if (!stuck) setDrawerOpen(false);
  }, [stuck]);

  const filterCount = skills.length + (resumeOnly ? 1 : 0);
  const filtersActive = Boolean(query.trim() || skills.length || resumeOnly);

  function toggleSkill(key: string) {
    setSkills((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));
  }

  function clearAll() {
    setQuery("");
    setSkills([]);
    setResumeOnly(false);
    inputRef.current?.focus();
  }

  return (
    <div className="container page-enter">
      <header className="page-header" style={{ paddingBottom: 12 }}>
        <p className="eyebrow">Directory</p>
        <h1>Students</h1>
        <p>Every student in the AIML Class of 2024–2028. Search by name, USN, skill or keyword.</p>
      </header>

      <div ref={sentinelRef} className="finder-sentinel" aria-hidden="true" />
      <div className="finder-wrap" data-compact={(stuck && !drawerOpen) || undefined} data-stuck={stuck || undefined}>
        <div className="finder">
          <div className="finder-search" role="search">
            <SearchIcon />
            <label htmlFor="student-search" className="sr-only">Search students</label>
            <input
              ref={inputRef}
              id="student-search"
              type="search"
              placeholder="Search by name, USN, or skill…"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && query) {
                  event.preventDefault();
                  setQuery("");
                }
              }}
            />
            {query ? (
              <button type="button" className="icon-btn" onClick={() => { setQuery(""); inputRef.current?.focus(); }} aria-label="Clear search">
                <XIcon />
              </button>
            ) : (
              <kbd className="kbd" aria-hidden="true">/</kbd>
            )}
            {stuck && (
              <button
                type="button"
                className="finder-toggle"
                aria-expanded={drawerOpen}
                aria-controls="finder-drawer"
                onClick={() => setDrawerOpen((open) => !open)}
              >
                <FilterIcon />
                <span>Filters</span>
                {filterCount > 0 && <strong>{filterCount}</strong>}
              </button>
            )}
          </div>

          <div className="finder-drawer" id="finder-drawer">
            <div>
              <div className="finder-filters">
                <button
                  type="button"
                  role="switch"
                  className="switch"
                  aria-checked={resumeOnly}
                  aria-label="Has resume"
                  onClick={() => setResumeOnly((v) => !v)}
                >
                  <span className="switch-track" aria-hidden="true" />
                  <span><span className="switch-label-long">Has </span>resume</span>
                </button>
                {skillOptions.length > 0 && (
                  <SkillRail options={skillOptions} selected={skills} onToggle={toggleSkill} />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="finder-meta">
        <div className="finder-count">
          <p aria-live="polite">
            {status !== "ready" ? (
              "Loading…"
            ) : filtersActive ? (
              <><strong>{results.length}</strong> of {students.length} students</>
            ) : (
              <><strong>{students.length}</strong> students</>
            )}
          </p>
          {filtersActive && (
            <button type="button" className="finder-clear" onClick={clearAll}>
              Clear filters
            </button>
          )}
        </div>
        <div className="finder-sort">
          <span aria-hidden="true">Sort by</span>
          <div className="segmented" role="group" aria-label="Sort students">
            <button type="button" aria-pressed={sort === "usn"} onClick={() => setSort("usn")}>USN</button>
            <button type="button" aria-pressed={sort === "name"} onClick={() => setSort("name")}>Name</button>
          </div>
        </div>
      </div>

      <div className="directory-grid">
        {status === "error" ? (
          <LoadError onRetry={retry} />
        ) : status === "loading" ? (
          <>
            <StudentGrid>
              {Array.from({ length: 8 }, (_, i) => <StudentCardSkeleton key={i} />)}
            </StudentGrid>
            <SlowNotice show={slow} />
          </>
        ) : results.length === 0 ? (
          <EmptyState
            icon={<SearchIcon />}
            title="No students match"
            action={filtersActive && <button type="button" className="btn btn-secondary" onClick={clearAll}>Clear filters</button>}
          >
            {query.trim() ? <>Nothing found for “{query.trim()}”. Try a different name, USN or skill.</> : "Try removing a filter."}
          </EmptyState>
        ) : (
          <StudentGrid>
            {results.map((s) => <StudentCard key={s.usn} student={s} />)}
          </StudentGrid>
        )}
      </div>
    </div>
  );
}
