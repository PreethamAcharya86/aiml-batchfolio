"use client";

import Link from "next/link";
import { useMemo } from "react";
import { GlyphBackground } from "@/components/ui/backgrounds-glyph";
import Avatar from "./components/Avatar";
import { TeamLanyardRail, type LanyardLink, type LanyardMember } from "./components/TeamLanyardRail";
import StudentCard, { StudentCardSkeleton, StudentGrid } from "./components/StudentCard";
import { LoadError, SlowNotice } from "./components/States";
import { useAuth } from "./components/AuthProvider";
import {
  ArrowRight,
  BranchIcon,
  CalendarIcon,
  FileIcon,
  PencilIcon,
  SearchIcon,
  UserIcon,
  UsersIcon,
} from "./components/icons";
import { BATCH_INFO } from "./lib/students-data.js";
import { displayName, relativeTime, safeUrl } from "./lib/format";
import { useStudents } from "./lib/useStudents";
import type { Student } from "./lib/types";

// The people who built Batchfolio. Matched to directory entries by name to link their profiles.
const CONTRIBUTORS = [
  { name: "Alok M Poojary", image: "/assets/Alok%20M%20Poojary.webp" },
  { name: "Lakshmeesha", image: "/assets/Lakshmeesha.webp" },
  { name: "Mohammed Fayaz", image: "/assets/Mohammed%20Fayaz.webp" },
  { name: "Preetham Acharya", image: "/assets/Preetham%20Acharya.webp" },
  { name: "Seemanth UK", image: "/assets/Seemanth%20UK.webp" },
];

/** Prefer the most complete profiles so the homepage shows the batch at its best. */
function completeness(s: Student) {
  return (s.photo ? 3 : 0) + (s.bio ? 3 : 0) + Math.min(s.skills.length, 5) * 0.4 + (s.resumeUrl ? 1 : 0);
}

function RecentlyUpdated({ students, loading }: { students: Student[]; loading: boolean }) {
  const recent = useMemo(
    () =>
      students
        .filter((s) => s.updatedAt && (s.bio || s.photo || s.skills.length))
        .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""))
        .slice(0, 5),
    [students],
  );

  if (!loading && recent.length === 0) return null;

  return (
    <aside className="card hero-panel" aria-labelledby="recent-title">
      <div className="hero-panel-head">
        <h2 id="recent-title">Recently updated profiles</h2>
        <Link href="/students" className="link-arrow" style={{ fontSize: 13 }}>
          All <ArrowRight />
        </Link>
      </div>
      <ul className="recent-list">
        {loading
          ? Array.from({ length: 5 }, (_, i) => (
              <li key={i} className="recent-item" aria-hidden="true">
                <span className="skeleton" style={{ width: 36, height: 36, borderRadius: "50%" }} />
                <div className="recent-meta">
                  <div className="skeleton" style={{ width: "55%", height: 12 }} />
                  <div className="skeleton" style={{ width: "35%", height: 10, marginTop: 6 }} />
                </div>
              </li>
            ))
          : recent.map((s) => {
              const name = displayName(s.fullName);
              return (
                <li key={s.usn}>
                  <Link href={`/students/${s.usn}`} className="recent-item">
                    <Avatar name={name} src={s.photo} size={36} decorative />
                    <span className="recent-meta">
                      <strong>{name}</strong>
                      <span>{s.skills.slice(0, 3).join(" · ") || s.usn}</span>
                    </span>
                    <time className="recent-time" dateTime={s.updatedAt || undefined}>
                      {relativeTime(s.updatedAt)}
                    </time>
                  </Link>
                </li>
              );
            })}
      </ul>
    </aside>
  );
}

export default function HomePage() {
  const { students, status, slow, retry } = useStudents();
  const { user, openLogin, openEditProfile } = useAuth();
  const loading = status === "loading";

  const featured = useMemo(
    () => [...students].sort((a, b) => completeness(b) - completeness(a)).slice(0, 4),
    [students],
  );
  const byName = useMemo(
    () => new Map(students.map((s) => [s.fullName.trim().toLowerCase(), s])),
    [students],
  );
  // Only real data goes on the badges: the photo, plus bio, skills and links from the student's own profile.
  const contributorBadges = useMemo<LanyardMember[]>(
    () =>
      CONTRIBUTORS.map((c, i) => {
        const match = byName.get(c.name.toLowerCase());
        const links = [
          match && { label: "Profile", href: `/students/${match.usn}` },
          match?.social.github && safeUrl(match.social.github) && { label: "GitHub", href: safeUrl(match.social.github)! },
          match?.social.linkedin && safeUrl(match.social.linkedin) && { label: "LinkedIn", href: safeUrl(match.social.linkedin)! },
        ].filter(Boolean) as LanyardLink[];
        return {
          id: c.name,
          name: c.name,
          role: "Batchfolio contributor",
          team: match ? `AIML · ${match.usn}` : "AIML · 2024–2028",
          image: c.image,
          bio: match?.bio || undefined,
          tags: match?.skills.slice(0, 3),
          links,
          tone: ((i % 5) + 1) as LanyardMember["tone"],
        };
      }),
    [byName],
  );
  const resumeCount = students.filter((s) => s.resumeUrl).length;
  const strength = status === "ready" && students.length > 0 ? students.length : BATCH_INFO.strength;

  return (
    <div className="page-enter">
      <GlyphBackground className="hero-glyph" fontSize={11}>
        <div className="container hero-glyph-content">
          <section className="hero" aria-labelledby="hero-title">
            <div>
              <span className="pill">
                <span className="pill-dot" aria-hidden="true" />
                Class of 2024–2028 · MITE
              </span>
              <h1 id="hero-title">
                AIML <span>Batchfolio</span>
              </h1>
              <p className="hero-lede">
                A unified platform showcasing the people, projects, skills and achievements of the AI &amp; Machine
                Learning department.
              </p>
              <div className="hero-actions">
                <Link href="/students" className="btn btn-primary btn-lg">
                  Explore students <ArrowRight />
                </Link>
                <Link href="/resumes" className="btn btn-secondary btn-lg">
                  Browse resumes
                </Link>
              </div>
              <SlowNotice show={slow} />
            </div>
            <RecentlyUpdated students={students} loading={loading} />
          </section>
        </div>
      </GlyphBackground>

      <div className="container">
        <section className="stats" aria-label="Department at a glance">
          <div className="card stat">
            <span className="stat-icon"><BranchIcon /></span>
            <div>
              <p className="stat-label">Branch</p>
              <p className="stat-value">AIML</p>
              <p className="stat-sub">Artificial Intelligence &amp; Machine Learning</p>
            </div>
          </div>
          <div className="card stat">
            <span className="stat-icon"><CalendarIcon /></span>
            <div>
              <p className="stat-label">Batch</p>
              <p className="stat-value">2024–2028</p>
              <p className="stat-sub">Four-year B.E. programme</p>
            </div>
          </div>
          <div className="card stat">
            <span className="stat-icon"><UsersIcon /></span>
            <div>
              <p className="stat-label">Strength</p>
              <p className="stat-value">{strength}</p>
              <p className="stat-sub">
                Enrolled students{status === "ready" && resumeCount > 0 ? ` · ${resumeCount} resumes` : ""}
              </p>
            </div>
          </div>
        </section>

        <section className="section" aria-labelledby="featured-title">
          <div className="section-head">
            <div>
              <h2 id="featured-title">Meet the batch</h2>
              <p>A few of the profiles in the directory.</p>
            </div>
            <Link href="/students" className="link-arrow">
              View all {status === "ready" ? students.length : ""} students <ArrowRight />
            </Link>
          </div>
          {status === "error" ? (
            <LoadError onRetry={retry} />
          ) : (
            <StudentGrid>
              {loading
                ? Array.from({ length: 4 }, (_, i) => <StudentCardSkeleton key={i} />)
                : featured.map((s) => <StudentCard key={s.usn} student={s} />)}
            </StudentGrid>
          )}
        </section>

        <section className="section" aria-labelledby="quick-title">
          <div className="section-head">
            <h2 id="quick-title">Quick access</h2>
          </div>
          <div className="quick-grid">
            <Link href="/students" className="card card-interactive quick-card">
              <span className="stat-icon"><SearchIcon /></span>
              <div>
                <h3>Student directory</h3>
                <p>Search by name, USN or skill.</p>
              </div>
            </Link>
            <Link href="/resumes" className="card card-interactive quick-card">
              <span className="stat-icon"><FileIcon /></span>
              <div>
                <h3>Resume vault</h3>
                <p>Preview and download resumes.</p>
              </div>
            </Link>
            <Link href="/#contributors" className="card card-interactive quick-card">
              <span className="stat-icon"><UsersIcon /></span>
              <div>
                <h3>Contributors</h3>
                <p>The team behind Batchfolio.</p>
              </div>
            </Link>
            {user ? (
              <button type="button" onClick={openEditProfile} className="card card-interactive quick-card">
                <span className="stat-icon"><PencilIcon /></span>
                <div>
                  <h3>Your profile</h3>
                  <p>Update your details and resume.</p>
                </div>
              </button>
            ) : (
              <button type="button" onClick={openLogin} className="card card-interactive quick-card">
                <span className="stat-icon"><UserIcon /></span>
                <div>
                  <h3>Student login</h3>
                  <p>Edit your profile and resume.</p>
                </div>
              </button>
            )}
          </div>
        </section>

        <section className="section" id="contributors" aria-labelledby="contributors-title">
          <div className="section-head">
            <div>
              <h2 id="contributors-title">Project contributors</h2>
              <p>The team behind the vision, architecture and development of AIML Batchfolio.</p>
            </div>
          </div>
          <TeamLanyardRail
            items={contributorBadges}
            caption="Hover a badge to meet the team, then click to flip it."
            className="contributors-rail"
          />
        </section>
      </div>
    </div>
  );
}
