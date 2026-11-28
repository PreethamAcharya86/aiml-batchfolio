"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Avatar from "./Avatar";
import Logo from "./Logo";
import MobileMenu from "./MobileMenu";
import ThemeToggle from "./ThemeToggle";
import { useAuth } from "./AuthProvider";
import { ChevronDown, LogOutIcon, PencilIcon, UserIcon } from "./icons";
import { displayName, firstName } from "../lib/format";

const LINKS = [
  { href: "/", label: "Home", match: (p: string) => p === "/" },
  { href: "/students", label: "Students", match: (p: string) => p.startsWith("/students") },
  { href: "/resumes", label: "Resumes", match: (p: string) => p.startsWith("/resumes") },
  { href: "/#contributors", label: "Contributors", match: () => false },
];

function AccountMenu() {
  const { user, openEditProfile, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector<HTMLButtonElement>(".account-trigger")?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) return null;
  const name = displayName(user.name);

  return (
    <div className="account" ref={ref}>
      <button
        type="button"
        className="account-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Avatar name={name} src={user.photo} size={28} decorative />
        <span>{firstName(name)}</span>
        <ChevronDown />
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-head">
            <strong>{name}</strong>
            <span className="mono">{user.usn}</span>
          </div>
          <Link role="menuitem" className="menu-item" href={`/students/${user.usn}`} onClick={() => setOpen(false)}>
            <UserIcon /> View public profile
          </Link>
          <button
            role="menuitem"
            type="button"
            className="menu-item"
            onClick={() => {
              setOpen(false);
              openEditProfile();
            }}
          >
            <PencilIcon /> Edit profile
          </button>
          <button
            role="menuitem"
            type="button"
            className="menu-item"
            onClick={() => {
              setOpen(false);
              logout();
            }}
          >
            <LogOutIcon /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

export default function SiteNav() {
  const pathname = usePathname() || "/";
  const { user, ready, openLogin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMobileOpen(false), [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  return (
    <header className={`nav${scrolled || mobileOpen ? " is-scrolled" : ""}`}>
      <div className="container nav-inner">
        <Link href="/" className="brand" aria-label="AIML Batchfolio home">
          <Logo />
          <span className="brand-text">
            <span className="brand-name">AIML Batchfolio</span>
            <span className="brand-sub">Class of 2024–2028</span>
          </span>
        </Link>

        <nav aria-label="Primary">
          <ul className="nav-links">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="nav-link" aria-current={link.match(pathname) ? "page" : undefined}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="nav-actions">
          <ThemeToggle />
          {ready && (user ? <AccountMenu /> : (
            <button type="button" className="btn btn-secondary btn-sm nav-login" onClick={openLogin}>
              Log in
            </button>
          ))}
          <button
            type="button"
            className="icon-btn nav-menu-btn"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            onClick={() => setMobileOpen((value) => !value)}
          >
            <span className="burger" aria-hidden="true"><i /><i /></span>
          </button>
        </div>
      </div>

      {mobileOpen && <MobileMenu pathname={pathname} onClose={() => setMobileOpen(false)} />}
    </header>
  );
}
