"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, MailCheck, X } from "lucide-react";
import { getBackendClient } from "@/lib/backendClient";
import { interpolate } from "@/lib/i18n";
import { useSurvive72 } from "./Survive72Provider";

type AuthMode = "signin" | "signup" | "verify_pending" | "forgot";

const EMAIL_COOLDOWN_SECONDS = 60;

interface AuthErrorShape {
  code?: string;
  status?: number;
  retryAfter?: number;
}

export function AuthModal() {
  const { authModalOpen, closeAuthModal, refreshSession, t } = useSurvive72();
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const [mode, setMode] = useState<AuthMode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [forgotCooldown, setForgotCooldown] = useState(0);

  // Sync open state with native modal <dialog>.showModal() / .close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (authModalOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [authModalOpen]);

  // Light-dismiss fallback for browsers without <dialog closedby="any"> (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof HTMLDialogElement === "undefined") return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const onClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const isDialogContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!isDialogContent && dialog.open) {
        dialog.close();
      }
    };

    dialog.addEventListener("click", onClick);
    return () => dialog.removeEventListener("click", onClick);
  }, []);

  // Countdown timers for resend verification and password-reset requests
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = window.setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [resendCooldown]);

  useEffect(() => {
    if (forgotCooldown <= 0) return;
    const id = window.setTimeout(() => {
      setForgotCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [forgotCooldown]);

  function extractRetrySeconds(error?: AuthErrorShape): number {
    if (
      typeof error?.retryAfter === "number" &&
      Number.isFinite(error.retryAfter) &&
      error.retryAfter > 0
    ) {
      return Math.ceil(error.retryAfter);
    }
    return EMAIL_COOLDOWN_SECONDS;
  }

  function mapAuthError(error?: AuthErrorShape): string {
    if (!error) return t.auth.errors.generic;
    if (error.status === 0) return t.auth.errors.unreachable;
    if (error.code === "over_request_rate_limit" || error.status === 429) {
      return interpolate(t.auth.errors.rateLimitedFormat, {
        seconds: extractRetrySeconds(error),
      });
    }
    switch (error.code) {
      case "INVALID_EMAIL_OR_PASSWORD":
        return t.auth.errors.invalidCreds;
      case "PASSWORD_TOO_SHORT":
        return t.auth.errors.passwordShort;
      case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      case "USER_ALREADY_EXISTS":
        return t.auth.errors.userExists;
      case "EMAIL_NOT_VERIFIED":
        return t.auth.errors.emailNotVerified;
      case "INVALID_CALLBACK_URL":
        return t.auth.errors.invalidCallback;
      default:
        return t.auth.errors.generic;
    }
  }

  function handleDialogClose() {
    setErrorMsg(null);
    setInfoMsg(null);
    setShowPassword(false);
    setMode("signin");
    closeAuthModal();
  }

  function switchMode(next: AuthMode) {
    setMode(next);
    setErrorMsg(null);
    setInfoMsg(null);
    setShowPassword(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const client = getBackendClient();
    if (!client) {
      setErrorMsg(t.auth.errors.unreachable);
      return;
    }

    const trimmedEmail = email.trim();
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";

    setSubmitting(true);
    try {
      if (mode === "signup") {
        const res = await client.auth.signUp.email({
          email: trimmedEmail,
          password,
          name: name.trim() || trimmedEmail.split("@")[0] || "Family",
          callbackURL: `${origin}/auth/verified`,
        });
        if (res.error) {
          const errShape = res.error as AuthErrorShape;
          if (
            errShape.code === "over_request_rate_limit" ||
            errShape.status === 429
          ) {
            setResendCooldown(extractRetrySeconds(errShape));
          }
          setErrorMsg(mapAuthError(errShape));
          return;
        }
        // When requireEmailVerification is enabled, signUp returns no session.
        // Do NOT call signIn.email here: that would overwrite callbackURL and consume the 60s email throttle.
        if (!res.data?.session) {
          setPendingEmail(trimmedEmail);
          setPassword("");
          setShowPassword(false);
          setResendCooldown(EMAIL_COOLDOWN_SECONDS);
          setMode("verify_pending");
          return;
        }
      } else if (mode === "forgot") {
        if (forgotCooldown > 0) return;
        const res = await client.auth.requestPasswordReset({
          email: trimmedEmail,
          redirectTo: `${origin}/auth/reset-password`,
        });
        if (res.error) {
          const errShape = res.error as AuthErrorShape;
          if (
            errShape.code === "over_request_rate_limit" ||
            errShape.status === 429
          ) {
            setForgotCooldown(extractRetrySeconds(errShape));
          }
          setErrorMsg(mapAuthError(errShape));
          return;
        }
        setForgotCooldown(EMAIL_COOLDOWN_SECONDS);
        setInfoMsg(t.auth.forgotSentNotice);
        return;
      } else {
        const res = await client.auth.signIn.email({
          email: trimmedEmail,
          password,
        });
        if (res.error) {
          const errShape = res.error as AuthErrorShape;
          if (errShape.code === "EMAIL_NOT_VERIFIED") {
            setPendingEmail(trimmedEmail);
            setPassword("");
            setShowPassword(false);
            setResendCooldown(EMAIL_COOLDOWN_SECONDS);
            setErrorMsg(t.auth.errors.emailNotVerified);
            setMode("verify_pending");
            return;
          }
          setErrorMsg(mapAuthError(errShape));
          return;
        }
      }

      await refreshSession();
      setPassword("");
      setShowPassword(false);
      dialogRef.current?.close();
    } catch {
      setErrorMsg(t.auth.errors.unreachable);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendVerification() {
    if (resendCooldown > 0 || submitting) return;
    setErrorMsg(null);
    setInfoMsg(null);

    const client = getBackendClient();
    if (!client) {
      setErrorMsg(t.auth.errors.unreachable);
      return;
    }

    const targetEmail = (pendingEmail || email).trim();
    if (!targetEmail) return;

    const origin =
      typeof window !== "undefined" ? window.location.origin : "";

    setSubmitting(true);
    try {
      const res = await client.auth.resendVerificationEmail({
        email: targetEmail,
        callbackURL: `${origin}/auth/verified`,
      });
      if (res.error) {
        const errShape = res.error as AuthErrorShape;
        if (
          errShape.code === "over_request_rate_limit" ||
          errShape.status === 429
        ) {
          setResendCooldown(extractRetrySeconds(errShape));
        }
        setErrorMsg(mapAuthError(errShape));
        return;
      }
      setResendCooldown(EMAIL_COOLDOWN_SECONDS);
      setInfoMsg(t.auth.resendSentNotice);
    } catch {
      setErrorMsg(t.auth.errors.unreachable);
    } finally {
      setSubmitting(false);
    }
  }

  const headingTitle =
    mode === "signin"
      ? t.auth.signInTitle
      : mode === "signup"
        ? t.auth.signUpTitle
        : mode === "verify_pending"
          ? t.auth.verifyTitle
          : t.auth.forgotTitle;

  return (
    <dialog
      ref={dialogRef}
      id="auth-modal-dialog"
      aria-labelledby="auth-modal-title"
      onClose={handleDialogClose}
      className="no-print m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-[var(--color-line)] bg-white p-0 shadow-2xl"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-2">
          <h2 id="auth-modal-title" className="text-base font-bold text-[#111827]">
            {headingTitle}
          </h2>
          <button
            type="button"
            id="auth-close-btn"
            onClick={() => dialogRef.current?.close()}
            aria-label={t.auth.closeLabel}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#52525b] hover:bg-[#f4f4f1] hover:text-[#111827]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {(mode === "signin" || mode === "signup") && (
          <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-[#f4f4f1] p-1">
            <button
              type="button"
              id="auth-tab-signin"
              onClick={() => switchMode("signin")}
              className={`min-h-11 rounded-lg text-sm font-semibold transition-colors ${
                mode === "signin"
                  ? "bg-white text-[#111827] shadow-xs"
                  : "text-[#52525b]"
              }`}
            >
              {t.auth.tabSignIn}
            </button>
            <button
              type="button"
              id="auth-tab-signup"
              onClick={() => switchMode("signup")}
              className={`min-h-11 rounded-lg text-sm font-semibold transition-colors ${
                mode === "signup"
                  ? "bg-white text-[#111827] shadow-xs"
                  : "text-[#52525b]"
              }`}
            >
              {t.auth.tabSignUp}
            </button>
          </div>
        )}

        {mode === "verify_pending" ? (
          <div id="auth-verify-pending" className="mt-4 space-y-3">
            <div className="flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50/60 p-3 text-xs text-teal-950">
              <MailCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-semibold break-all">
                  {pendingEmail || email}
                </p>
                <p>{t.auth.verifyPendingBody}</p>
                <p className="text-[11px] text-teal-900">
                  {t.auth.verifyEmailLangNote}
                </p>
              </div>
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {errorMsg}
              </p>
            )}

            {infoMsg && (
              <p
                role="status"
                className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900"
              >
                {infoMsg}
              </p>
            )}

            <button
              type="button"
              id="auth-resend-verification-btn"
              disabled={submitting || resendCooldown > 0}
              onClick={() => void handleResendVerification()}
              className="flex min-h-11 w-full items-center justify-center rounded-lg border border-[var(--color-line)] bg-[#fafaf8] px-4 text-sm font-semibold text-[#111827] hover:bg-[#efeee9] disabled:opacity-60"
            >
              {resendCooldown > 0
                ? interpolate(t.auth.resendCooldownFormat, {
                    seconds: resendCooldown,
                  })
                : t.auth.resendBtn}
            </button>

            <button
              type="button"
              id="auth-back-signin-btn"
              onClick={() => switchMode("signin")}
              className="flex min-h-11 w-full items-center justify-center rounded-lg bg-[#111827] px-4 text-sm font-semibold text-white hover:bg-[#1f2937]"
            >
              {t.auth.backToSignIn}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            {mode === "forgot" && (
              <p className="text-xs text-[#52525b]">{t.auth.forgotDesc}</p>
            )}

            {mode === "signup" && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1 block text-xs font-semibold text-[#3f3f46]"
                >
                  {t.auth.nameLabel}
                </label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[var(--color-line)] bg-[#fafaf8] px-3 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1 block text-xs font-semibold text-[#3f3f46]"
              >
                {t.auth.emailLabel}
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                spellCheck={false}
                enterKeyHint={mode === "forgot" ? "done" : "next"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-[var(--color-line)] bg-[#fafaf8] px-3 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
              />
            </div>

            {mode !== "forgot" && (
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-semibold text-[#3f3f46]"
                  >
                    {t.auth.passwordLabel}
                  </label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      id="auth-forgot-link"
                      onClick={() => switchMode("forgot")}
                      className="text-xs font-medium text-[#0f766e] underline underline-offset-2 hover:text-[#115e59]"
                    >
                      {t.auth.forgotPasswordLink}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    enterKeyHint="done"
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-[var(--color-line)] bg-[#fafaf8] py-2 pl-3 pr-11 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
                  />
                  <button
                    type="button"
                    id="auth-toggle-password"
                    aria-label={
                      showPassword
                        ? t.auth.hidePasswordAria
                        : t.auth.showPasswordAria
                    }
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-[#52525b] hover:text-[#111827]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {errorMsg && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {errorMsg}
              </p>
            )}

            {infoMsg && (
              <p
                role="status"
                className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900"
              >
                {infoMsg}
              </p>
            )}

            <button
              type="submit"
              id="auth-submit-btn"
              disabled={submitting || (mode === "forgot" && forgotCooldown > 0)}
              className="flex min-h-11 w-full items-center justify-center rounded-lg bg-[#111827] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1f2937] disabled:opacity-60"
            >
              {submitting
                ? t.auth.submitting
                : mode === "signin"
                  ? t.auth.submitSignIn
                  : mode === "signup"
                    ? t.auth.submitSignUp
                    : forgotCooldown > 0
                      ? interpolate(t.auth.resendCooldownFormat, {
                          seconds: forgotCooldown,
                        })
                      : t.auth.submitForgot}
            </button>

            {mode === "forgot" && (
              <button
                type="button"
                id="auth-back-signin-btn"
                onClick={() => switchMode("signin")}
                className="flex min-h-11 w-full items-center justify-center rounded-lg border border-[var(--color-line)] bg-[#fafaf8] px-4 text-sm font-semibold text-[#111827] hover:bg-[#efeee9]"
              >
                {t.auth.backToSignIn}
              </button>
            )}
          </form>
        )}

        <p className="mt-3 text-center text-[11px] text-[#52525b]">
          {t.auth.guestNote}
        </p>
      </div>
    </dialog>
  );
}
