"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Dialog from "./components/Dialog";
import { AlertIcon, LockIcon } from "./components/icons";
import { ApiService, setOtpVerified } from "./lib/api.js";

/** Sends, resends and verifies the profile-editing OTP. Shared by the modal and the /profile gate. */
export function useOtpFlow(active: boolean, onVerified: () => void) {
  const [otp, setOtp] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const sendCode = useCallback(async (isResend: boolean) => {
    setIsSending(true);
    setError("");
    try {
      const result = await ApiService.sendOtp(isResend);
      const email = result.masked_email || "your registered email";
      setMaskedEmail(email);
      if (result.already_sent) {
        setNotice(`A code was already sent to ${email}. Check your inbox, or request a new one.`);
      } else {
        setNotice(`Code sent to ${email}.`);
        setCooldown(30);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send verification code.");
    } finally {
      setIsSending(false);
    }
  }, []);

  useEffect(() => {
    if (!active) {
      setError("");
      setOtp("");
      return;
    }
    void sendCode(false);
  }, [active, sendCode]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((value) => value - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function verify(event: FormEvent) {
    event.preventDefault();
    if (!otp.trim()) {
      setError("Please enter the 6-digit verification code.");
      return;
    }
    setIsVerifying(true);
    setError("");
    try {
      await ApiService.verifyOtp(otp.trim());
      setOtpVerified(true);
      onVerified();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid or expired code.");
    } finally {
      setIsVerifying(false);
    }
  }

  return { otp, setOtp, maskedEmail, isSending, isVerifying, error, notice, cooldown, sendCode, verify };
}

export function OtpForm({
  flow,
  submitLabel,
  footer,
}: {
  flow: ReturnType<typeof useOtpFlow>;
  submitLabel: string;
  footer?: React.ReactNode;
}) {
  const { otp, setOtp, isSending, isVerifying, error, notice, cooldown, sendCode, verify } = flow;
  return (
    <form onSubmit={verify} className="stack">
      {notice && !error && (
        <div className="alert alert-info" role="status">
          <span>{notice}</span>
        </div>
      )}
      <div className="field">
        <label htmlFor="otp-input">Verification code</label>
        <input
          id="otp-input"
          className="input input-otp"
          type="text"
          inputMode="numeric"
          maxLength={6}
          autoComplete="one-time-code"
          placeholder="000000"
          value={otp}
          onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
          autoFocus
        />
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertIcon />
          <span>{error}</span>
        </div>
      )}

      <div className="stack-sm">
        <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={isVerifying || otp.length < 6}>
          {isVerifying ? "Verifying…" : submitLabel}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-block"
          onClick={() => void sendCode(true)}
          disabled={isSending || cooldown > 0}
        >
          {isSending ? "Sending code…" : cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
        </button>
        {footer}
      </div>
    </form>
  );
}

type OtpModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

export default function OtpVerificationModal({ isOpen, onClose, onSuccess }: OtpModalProps) {
  const flow = useOtpFlow(isOpen, onSuccess);

  return (
    <Dialog open={isOpen} onClose={onClose} labelledBy="otp-title">
      <div className="dialog-body">
        <div className="dialog-head">
          <div className="dialog-icon">
            <LockIcon />
          </div>
          <h2 id="otp-title">Verify it&apos;s you</h2>
          <p>
            Enter the 6-digit code sent to <strong>{flow.maskedEmail || "your email"}</strong> to edit your profile.
          </p>
        </div>
        <OtpForm flow={flow} submitLabel="Verify and continue" />
      </div>
    </Dialog>
  );
}
