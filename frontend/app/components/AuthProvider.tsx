"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import LoginModal, { type LoginUser } from "../LoginModal";
import OtpVerificationModal from "../OtpVerificationModal";
import { ApiService, clearToken, getToken, isOtpVerified } from "../lib/api.js";
import type { CurrentUser } from "../lib/types";

type AuthContextValue = {
  user: CurrentUser | null;
  /** False until the stored session has been checked, so the nav doesn't flash "Log in". */
  ready: boolean;
  /** Pass the click event so the dialog can grow out of the button that was pressed. */
  openLogin: (event?: unknown) => void;
  /** Goes to /profile, asking for the email OTP first when the account has an email. */
  openEditProfile: () => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}

type ProfileRow = { name: string; usn: string; email: string | null; profile_picture_url: string | null };

function toUser(profile: ProfileRow): CurrentUser {
  return {
    name: profile.name,
    usn: profile.usn,
    email: profile.email,
    photo: profile.profile_picture_url || null,
  };
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [ready, setReady] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);

  const refreshUser = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      return;
    }
    try {
      setUser(toUser(await ApiService.getMyProfile()));
    } catch (error) {
      console.error("Could not restore the logged-in student:", error);
      if (!getToken()) setUser(null);
    }
  }, []);

  useEffect(() => {
    void refreshUser().finally(() => setReady(true));
  }, [refreshUser]);

  const loginTrigger = useRef<HTMLElement | null>(null);
  const openLogin = useCallback((event?: unknown) => {
    const pressed = (event as { currentTarget?: unknown } | undefined)?.currentTarget;
    loginTrigger.current = pressed instanceof HTMLElement ? pressed : null;
    setLoginOpen(true);
  }, []);

  /** The pressed button if it is still on screen, else the nav's login or menu button. */
  const getLoginOrigin = useCallback(() => {
    const visible = (el: Element | null): el is HTMLElement => {
      if (!(el instanceof HTMLElement) || !el.isConnected) return false;
      const box = el.getBoundingClientRect();
      return box.width > 0 && box.bottom > 0 && box.top < window.innerHeight;
    };
    const candidates = [loginTrigger.current, ...document.querySelectorAll(".nav-login, .nav-menu-btn")];
    return candidates.find(visible) ?? null;
  }, []);

  const openEditProfile = useCallback(() => {
    if (!user?.email || isOtpVerified()) {
      router.push("/profile");
    } else {
      setOtpOpen(true);
    }
  }, [router, user]);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    if (pathname?.startsWith("/profile")) router.push("/");
  }, [pathname, router]);

  function handleLoginSuccess(loginUser: LoginUser) {
    setLoginOpen(false);
    setUser({ name: loginUser.name, usn: loginUser.usn, email: loginUser.email, photo: null });
    void refreshUser();
    // First login: the account needs an email before OTP-protected editing works.
    if (!loginUser.email || !loginUser.email.trim()) {
      router.push("/profile");
    }
  }

  const value = useMemo(
    () => ({ user, ready, openLogin, openEditProfile, logout, refreshUser }),
    [user, ready, openLogin, openEditProfile, logout, refreshUser],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <LoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        getOrigin={getLoginOrigin}
      />
      <OtpVerificationModal
        isOpen={otpOpen}
        onClose={() => setOtpOpen(false)}
        onSuccess={() => {
          setOtpOpen(false);
          router.push("/profile");
        }}
      />
    </AuthContext.Provider>
  );
}
