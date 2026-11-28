"use client";

import { FormEvent, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, type Variants } from "motion/react";
import { ArrowRight, CalendarDays, CircleAlert, LockKeyhole } from "lucide-react";
import Dialog from "./components/Dialog";
import Avatar from "./components/Avatar";
import Logo from "./components/Logo";
import NeuralArt from "./components/NeuralArt";
import { Input } from "@/components/ui/input";
import { DateCalendar } from "@/components/ui/date-calendar";
import { formatDate, maskDate, parseDate } from "@/lib/date";
import { ApiService } from "./lib/api.js";
import { displayName } from "./lib/format";
import type { Student } from "./lib/types";

export type LoginUser = {
  id: number;
  name: string;
  usn: string;
  email: string | null;
};

type LoginModalProps = {
  open: boolean;
  onClose: () => void;
  onLoginSuccess: (user: LoginUser) => void;
  getOrigin?: () => HTMLElement | null;
};

function isLoginUser(value: unknown): value is LoginUser {
  if (typeof value !== "object" || value === null) return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.id === "number" &&
    typeof user.name === "string" &&
    typeof user.usn === "string" &&
    (typeof user.email === "string" || user.email === null)
  );
}

const form: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.24 } },
};

const row: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 26 } },
};

export default function LoginModal({ open, onClose, onLoginSuccess, getOrigin }: LoginModalProps) {
  const [usn, setUsn] = useState("");
  const [dob, setDob] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [error, setError] = useState("");
  // Counts failures so the same message shakes again on every retry.
  const [attempt, setAttempt] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const calendarButton = useRef<HTMLButtonElement>(null);
  const date = parseDate(dob);

  function close() {
    setError("");
    setCalendarOpen(false);
    onClose();
  }

  function closeCalendar() {
    setCalendarOpen(false);
    // The form is inert while the calendar is up, so wait a tick before focusing.
    setTimeout(() => calendarButton.current?.focus({ preventScroll: true }), 0);
  }

  function fail(message: string) {
    setError(message);
    setAttempt((n) => n + 1);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!date) {
      fail("Enter your date of birth as DD/MM/YYYY.");
      return;
    }
    setIsSubmitting(true);

    try {
      // The backend expects the date of birth as DDMMYYYY.
      const result = await ApiService.login({ usn: usn.trim().toUpperCase(), password: dob.replace(/\D/g, "") });
      if (!isLoginUser(result.user)) {
        throw new Error("The server returned an invalid login response.");
      }
      setUsn("");
      setDob("");
      onLoginSuccess(result.user);
    } catch (loginError) {
      fail(loginError instanceof Error ? loginError.message : "Login failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Greet the student as they type, using only the directory already loaded in this tab.
  const typed = usn.trim().toUpperCase();
  const match = open
    ? (ApiService.getCachedStudents() as Student[] | null)?.find((s) => s.usn === typed)
    : undefined;

  return (
    <Dialog open={open} onClose={close} labelledBy="login-title" className="dialog-login" getOrigin={getOrigin}>
      <MotionConfig reducedMotion="user">
        <div className="login">
          <div className="login-art">
            <NeuralArt seed={match?.usn ?? "AIML-2024-2028"} height={420} />
            <motion.div
              className="login-brand"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Logo size={36} />
              <span>AIML Batchfolio</span>
            </motion.div>
            <div className="login-greeting" aria-live="polite">
              <AnimatePresence mode="wait">
                {match ? (
                  <motion.div
                    key={match.usn}
                    className="login-match"
                    initial={{ opacity: 0, y: 24, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 12 }}
                    transition={{ type: "spring", stiffness: 340, damping: 24 }}
                  >
                    <Avatar name={displayName(match.fullName)} src={match.photo} size={52} decorative />
                    <div>
                      <small>Welcome back</small>
                      <strong>{displayName(match.fullName)}</strong>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="intro" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                    <p className="login-headline">Your work deserves to be seen.</p>
                    <p className="login-sub">Class of 2024–2028 · AI &amp; Machine Learning</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="login-panel">
            <motion.form
              className="login-form"
              variants={form}
              initial="hidden"
              animate="show"
              onSubmit={handleSubmit}
              noValidate
              inert={calendarOpen}
            >
              <motion.div className="login-head" variants={row}>
                <h2 id="login-title">Student login</h2>
                <p>Sign in to manage your profile and resume.</p>
              </motion.div>

              <motion.div className="ui-field ui-field-usn" variants={row}>
                <Input
                  label="USN"
                  id="login-usn"
                  name="usn"
                  autoComplete="username"
                  autoCapitalize="characters"
                  spellCheck={false}
                  required
                  value={usn}
                  onChange={(event) => setUsn(event.target.value.toUpperCase())}
                />
              </motion.div>

              <motion.div className="ui-field" variants={row}>
                <div className="ui-field-row">
                  <Input
                    label="Date of birth"
                    id="login-dob"
                    name="dob"
                    className="ui-grow"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={10}
                    required
                    aria-describedby="login-dob-hint"
                    value={dob}
                    onChange={(event) => setDob(maskDate(event.target.value))}
                  />
                  <motion.button
                    ref={calendarButton}
                    type="button"
                    className="ui-field-button"
                    onClick={() => setCalendarOpen(true)}
                    aria-label="Open calendar"
                    aria-expanded={calendarOpen}
                    whileHover={{ scale: 1.07 }}
                    whileTap={{ scale: 0.92 }}
                  >
                    <CalendarDays />
                  </motion.button>
                </div>
                <p className="login-hint" id="login-dob-hint">
                  <LockKeyhole /> DD/MM/YYYY, used as your password.
                </p>
              </motion.div>

              <AnimatePresence>
                {error && (
                  <motion.div
                    key="error"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <motion.div
                      key={attempt}
                      className="alert alert-error"
                      role="alert"
                      initial={{ x: 0 }}
                      animate={{ x: [0, -9, 8, -6, 4, 0] }}
                      transition={{ duration: 0.45 }}
                    >
                      <CircleAlert />
                      <span>{error}</span>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.div variants={row}>
                <motion.button
                  className="btn btn-primary btn-block login-submit"
                  disabled={isSubmitting}
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                >
                  {isSubmitting ? (
                    <><span className="spinner" aria-hidden="true" /> Signing in…</>
                  ) : (
                    <>Sign in <ArrowRight /></>
                  )}
                </motion.button>
              </motion.div>
            </motion.form>

            <AnimatePresence>
              {calendarOpen && (
                <DateCalendar
                  value={date}
                  onClose={closeCalendar}
                  onSelect={(picked) => {
                    setDob(formatDate(picked));
                    setError("");
                    closeCalendar();
                  }}
                />
              )}
            </AnimatePresence>
          </div>
        </div>
      </MotionConfig>
    </Dialog>
  );
}
