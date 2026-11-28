"use client";

import Link from "next/link";
import Avatar from "./Avatar";
import NeuralArt from "./NeuralArt";
import { useAuth } from "./AuthProvider";
import { ArrowRight, BranchIcon, FileIcon, HomeIcon, LogOutIcon, PencilIcon, UsersIcon } from "./icons";
import { displayName } from "../lib/format";

const ITEMS = [
  { href: "/", label: "Home", note: "Batch at a glance", Icon: HomeIcon },
  { href: "/students", label: "Students", note: "Search the directory", Icon: UsersIcon },
  { href: "/resumes", label: "Resumes", note: "Preview and download", Icon: FileIcon },
  { href: "/#contributors", label: "Contributors", note: "Who built this", Icon: BranchIcon },
];

const stagger = (index: number) => ({ "--i": index }) as React.CSSProperties;

export default function MobileMenu({ pathname, onClose }: { pathname: string; onClose: () => void }) {
  const { user, openLogin, openEditProfile, logout } = useAuth();
  const name = user ? displayName(user.name) : "";
  const isCurrent = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  /** Close first, then run the action, so dialogs don't open behind the menu. */
  const closeThen = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    <div
      className="mobile-sheet"
      id="mobile-menu"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="menu-panel">
        <nav aria-label="Mobile">
          <ul className="menu-tiles">
            {ITEMS.map(({ href, label, note, Icon }, index) => (
              <li key={href} style={stagger(index)}>
                <Link href={href} className="menu-tile" aria-current={isCurrent(href) ? "page" : undefined} onClick={onClose}>
                  <span className="menu-tile-icon"><Icon /></span>
                  <span className="menu-tile-text">
                    <strong>{label}</strong>
                    <small>{note}</small>
                  </span>
                  <ArrowRight className="menu-tile-arrow" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="menu-account" style={stagger(ITEMS.length)}>
          <div className="menu-account-art">
            <NeuralArt seed={user?.usn ?? "AIML-2024-2028"} />
          </div>
          {user ? (
            <div className="menu-account-body">
              <div className="menu-user">
                <Avatar name={name} src={user.photo} size={48} decorative />
                <div>
                  <strong>{name}</strong>
                  <span className="mono">{user.usn}</span>
                </div>
              </div>
              <div className="btn-row">
                <button type="button" className="btn btn-primary" onClick={closeThen(openEditProfile)}>
                  <PencilIcon /> Edit profile
                </button>
                <button type="button" className="btn btn-secondary" onClick={closeThen(logout)}>
                  <LogOutIcon /> Log out
                </button>
              </div>
            </div>
          ) : (
            <div className="menu-account-body">
              <strong className="menu-account-title">Your portfolio</strong>
              <p>Log in to edit your profile and upload your resume.</p>
              <button type="button" className="btn btn-primary btn-lg btn-block" onClick={closeThen(openLogin)}>
                Student login <ArrowRight />
              </button>
            </div>
          )}
        </div>

        <p className="menu-foot" style={stagger(ITEMS.length + 1)}>
          AI &amp; Machine Learning · MITE · 2024–2028
        </p>
      </div>
    </div>
  );
}
