"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";
import Logo from "./Logo";

export default function SiteFooter() {
  const { user, openLogin, openEditProfile } = useAuth();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-inner">
          <div className="footer-brand">
            <span className="brand">
              <Logo />
              <span className="brand-name" style={{ color: "var(--text)" }}>AIML Batchfolio</span>
            </span>
            <p>
              The portfolio platform of the Department of Artificial Intelligence &amp; Machine Learning, MITE —
              Class of 2024–2028.
            </p>
          </div>
          <div className="footer-links">
            <div>
              <h3>Explore</h3>
              <ul>
                <li><Link href="/students">Students</Link></li>
                <li><Link href="/resumes">Resume vault</Link></li>
                <li><Link href="/#contributors">Contributors</Link></li>
              </ul>
            </div>
            <div>
              <h3>Students</h3>
              <ul>
                {user ? (
                  <>
                    <li><button type="button" onClick={openEditProfile}>Edit profile</button></li>
                    <li><Link href={`/students/${user.usn}`}>Your public profile</Link></li>
                  </>
                ) : (
                  <li><button type="button" onClick={openLogin}>Student login</button></li>
                )}
              </ul>
            </div>
          </div>
        </div>
        <div className="footer-bottom">© 2024–2028 Department of AIML, MITE.</div>
      </div>
    </footer>
  );
}
