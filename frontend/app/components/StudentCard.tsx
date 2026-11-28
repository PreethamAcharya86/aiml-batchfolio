"use client";

import Link from "next/link";
import Avatar from "./Avatar";
import NeuralArt from "./NeuralArt";
import { ArrowRight } from "./icons";
import { displayName, toneFor } from "../lib/format";
import type { Student } from "../lib/types";

const MAX_SKILLS = 2;

export function SkillList({ skills, max }: { skills: string[]; max?: number }) {
  const shown = max ? skills.slice(0, max) : skills;
  const rest = skills.length - shown.length;
  return (
    <ul className="skills">
      {shown.map((skill) => (
        <li key={skill} className="skill">{skill}</li>
      ))}
      {rest > 0 && <li className="skill skill-more">+{rest}</li>}
    </ul>
  );
}

export default function StudentCard({ student }: { student: Student }) {
  const name = displayName(student.fullName);
  const roll = student.usn.match(/\d+$/)?.[0] ?? "";
  return (
    <Link
      href={`/students/${student.usn}`}
      className="card card-interactive student-card"
      data-tone={toneFor(student.usn)}
    >
      <div className="sc-cover">
        <NeuralArt seed={student.usn} />
        <span className="sc-roll" aria-hidden="true">{roll}</span>
      </div>
      <div className="sc-body">
        <div className="sc-avatar">
          <Avatar name={name} src={student.photo} size={76} decorative />
        </div>
        <h3 className="sc-name">{name}</h3>
        <span className="sc-usn mono">{student.usn}</span>
        <p className={`sc-bio${student.bio ? "" : " is-empty"}`}>
          {student.bio || "Profile details not added yet."}
        </p>
        {student.skills.length > 0 && <SkillList skills={student.skills} max={MAX_SKILLS} />}
        <div className="sc-foot">
          <span className={student.resumeUrl ? "status status-ok" : "status status-muted"}>
            {student.resumeUrl ? "Resume available" : "No resume yet"}
          </span>
          <span className="sc-go">
            <span className="sr-only">View profile</span>
            <ArrowRight />
          </span>
        </div>
      </div>
      <span className="sc-spot" aria-hidden="true" />
    </Link>
  );
}

export function StudentCardSkeleton() {
  return (
    <div className="card student-card" aria-hidden="true">
      <div className="sc-cover skeleton" style={{ borderRadius: 0 }} />
      <div className="sc-body">
        <div className="sc-avatar">
          <span className="skeleton" style={{ display: "block", width: 76, height: 76, borderRadius: 24 }} />
        </div>
        <div className="skeleton" style={{ width: "62%", height: 16 }} />
        <div className="skeleton" style={{ width: "36%", height: 10, marginTop: 10 }} />
        <div className="skeleton" style={{ width: "100%", height: 10, marginTop: 22 }} />
        <div className="skeleton" style={{ width: "78%", height: 10, marginTop: 8 }} />
        <div className="sc-foot">
          <span className="skeleton" style={{ width: 96, height: 10 }} />
        </div>
      </div>
    </div>
  );
}

export function StudentGrid({ children }: { children: React.ReactNode }) {
  return <div className="student-grid">{children}</div>;
}
