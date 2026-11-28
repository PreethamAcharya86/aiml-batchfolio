"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Avatar from "../../components/Avatar";
import ResumeViewer, { downloadResume } from "../../components/ResumeViewer";
import { SkillList } from "../../components/StudentCard";
import { EmptyState, LoadError, SlowNotice } from "../../components/States";
import { useAuth } from "../../components/AuthProvider";
import {
  ArrowLeft,
  DownloadIcon,
  ExternalIcon,
  EyeIcon,
  GitHubIcon,
  GlobeIcon,
  InstagramIcon,
  LinkedInIcon,
  MailIcon,
  PencilIcon,
  UserIcon,
} from "../../components/icons";
import { ApiService } from "../../lib/api.js";
import { displayName, displayUrl, safeUrl } from "../../lib/format";
import type { Student } from "../../lib/types";

type Status = "loading" | "ready" | "missing" | "error";

function useStudent(usn: string) {
  const [student, setStudent] = useState<Student | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [slow, setSlow] = useState(false);

  const load = useCallback(async () => {
    const cached = (ApiService.getCachedStudents() as Student[] | null)?.find((s) => s.usn === usn);
    if (cached) {
      setStudent(cached);
      setStatus("ready");
      return;
    }
    setStatus("loading");
    const timer = setTimeout(() => setSlow(true), 4000);
    try {
      setStudent((await ApiService.getStudentByUsn(usn)) as Student);
      setStatus("ready");
    } catch (error) {
      // The API answers 404 as "Student not found"; anything else is a connection problem.
      setStatus(error instanceof Error && error.message === "Student not found" ? "missing" : "error");
    } finally {
      clearTimeout(timer);
      setSlow(false);
    }
  }, [usn]);

  useEffect(() => {
    void load();
  }, [load]);

  return { student, status, slow, retry: load };
}

function ProfileSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="card profile-hero">
        <span className="skeleton" style={{ width: 112, height: 112, borderRadius: "50%" }} />
        <div style={{ flex: 1 }}>
          <div className="skeleton" style={{ width: "40%", height: 28 }} />
          <div className="skeleton" style={{ width: "30%", height: 14, marginTop: 12 }} />
          <div className="skeleton" style={{ width: "80%", height: 12, marginTop: 24 }} />
          <div className="skeleton" style={{ width: "60%", height: 12, marginTop: 8 }} />
        </div>
      </div>
    </div>
  );
}

export default function StudentProfile({ usn }: { usn: string }) {
  const { student, status, slow, retry } = useStudent(usn);
  const { user, openEditProfile } = useAuth();
  const [viewerOpen, setViewerOpen] = useState(false);

  useEffect(() => {
    if (student) document.title = `${displayName(student.fullName)} · AIML Batchfolio`;
  }, [student]);

  const back = (
    <Link href="/students" className="back-link">
      <ArrowLeft /> All students
    </Link>
  );

  if (status === "loading") {
    return (
      <div className="container">
        {back}
        <div style={{ marginTop: 20 }}><ProfileSkeleton /></div>
        <SlowNotice show={slow} />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="container">
        {back}
        <div style={{ marginTop: 20 }}><LoadError onRetry={retry} what="this profile" /></div>
      </div>
    );
  }

  if (status === "missing" || !student) {
    return (
      <div className="container">
        {back}
        <div style={{ marginTop: 20 }}>
          <EmptyState
            icon={<UserIcon />}
            title="Student not found"
            action={<Link href="/students" className="btn btn-secondary">Browse the directory</Link>}
          >
            There&apos;s no student with the USN <span className="mono">{usn}</span>.
          </EmptyState>
        </div>
      </div>
    );
  }

  const name = displayName(student.fullName);
  const isMe = user?.usn?.toUpperCase() === student.usn.toUpperCase();
  const resume = safeUrl(student.resumeUrl);
  const links = [
    { key: "github", label: "GitHub", href: safeUrl(student.social.github), icon: <GitHubIcon /> },
    { key: "linkedin", label: "LinkedIn", href: safeUrl(student.social.linkedin), icon: <LinkedInIcon /> },
    { key: "portfolio", label: "Portfolio", href: safeUrl(student.social.portfolio), icon: <GlobeIcon /> },
    { key: "instagram", label: "Instagram", href: safeUrl(student.social.instagram), icon: <InstagramIcon /> },
  ].filter((link): link is typeof link & { href: string } => Boolean(link.href));
  const email = student.social.email?.trim() || null;
  const hasDetails = Boolean(student.bio || student.skills.length);
  const mainHasContent = Boolean(student.skills.length || !hasDetails || resume);

  return (
    <div className="container page-enter">
      {back}

      <section className="card profile-hero" aria-labelledby="profile-name">
        <Avatar name={name} src={student.photo} size={112} priority />
        <div className="profile-hero-main">
          <h1 id="profile-name">{name}</h1>
          <div className="profile-meta">
            <span className="mono">{student.usn}</span>
            <span className="sep" aria-hidden="true" />
            <span>AI &amp; Machine Learning</span>
            <span className="sep" aria-hidden="true" />
            <span>Class of 2024–2028</span>
          </div>
          {student.bio && <p className="profile-lede">{student.bio}</p>}
          <div className="profile-actions">
            {resume && (
              <>
                <button type="button" className="btn btn-primary" onClick={() => setViewerOpen(true)}>
                  <EyeIcon /> View resume
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => downloadResume(student)}>
                  <DownloadIcon /> Download
                </button>
              </>
            )}
            {isMe && (
              <button type="button" className="btn btn-secondary" onClick={openEditProfile}>
                <PencilIcon /> Edit profile
              </button>
            )}
          </div>
        </div>
      </section>

      <div className={`profile-layout${mainHasContent ? "" : " profile-layout-even"}`}>
        <div style={mainHasContent ? undefined : { display: "contents" }}>
          {student.skills.length > 0 && (
            <section className="card panel" aria-labelledby="skills-title">
              <h2 id="skills-title">Skills</h2>
              <SkillList skills={student.skills} />
            </section>
          )}
          {!hasDetails && (
            <section className="card panel">
              <h2>About</h2>
              <p className="incomplete-note">
                {isMe
                  ? "Your profile is empty. Add a short bio and your skills so recruiters can find you."
                  : `${name.split(" ")[0]} hasn't added profile details yet.`}
              </p>
              {isMe && (
                <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 16 }} onClick={openEditProfile}>
                  <PencilIcon /> Complete your profile
                </button>
              )}
            </section>
          )}
          {resume && (
            <section className="card panel" aria-labelledby="resume-title">
              <h2 id="resume-title">Resume</h2>
              <div className="resume-tile" style={{ marginBottom: 0 }}>
                <span className="file-icon" aria-hidden="true">PDF</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong>Resume — {name}</strong>
                  <span>PDF document</span>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setViewerOpen(true)}>
                    <EyeIcon /> Preview
                  </button>
                  <button type="button" className="icon-btn icon-btn-bordered" onClick={() => downloadResume(student)} aria-label="Download resume">
                    <DownloadIcon />
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>

        <aside style={mainHasContent ? undefined : { display: "contents" }}>
          <section className="card panel" aria-labelledby="details-title">
            <h2 id="details-title">Details</h2>
            <dl className="detail-list">
              <div><dt>USN</dt><dd className="mono">{student.usn}</dd></div>
              <div><dt>Branch</dt><dd>{student.branch}</dd></div>
              <div><dt>Programme</dt><dd>B.E., 2024–2028</dd></div>
              <div><dt>Institute</dt><dd>MITE</dd></div>
            </dl>
          </section>

          {(links.length > 0 || email) && (
            <section className="card panel" aria-labelledby="links-title">
              <h2 id="links-title">Links</h2>
              <ul className="link-list">
                {email && (
                  <li>
                    <a className="link-row" href={`mailto:${email}`}>
                      <MailIcon />
                      <span>Email<small>{email}</small></span>
                    </a>
                  </li>
                )}
                {links.map((link) => (
                  <li key={link.key}>
                    <a className="link-row" href={link.href} target="_blank" rel="noopener noreferrer">
                      {link.icon}
                      <span>{link.label}<small>{displayUrl(link.href)}</small></span>
                      <ExternalIcon className="ext" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      <ResumeViewer student={viewerOpen ? student : null} onClose={() => setViewerOpen(false)} />
    </div>
  );
}
