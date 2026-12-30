"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { getBackendClient } from "@/lib/backendClient";
import { useSurvive72 } from "./Survive72Provider";

export function AuthModal() {
  const { authModalOpen, closeAuthModal, refreshSession, t } = useSurvive72();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!authModalOpen) return null;

  function mapAuthError(code?: string, status?: number): string {
    if (status === 0) return t.auth.errors.unreachable;
    switch (code) {
      case "INVALID_EMAIL_OR_PASSWORD":
        return t.auth.errors.invalidCreds;
      case "PASSWORD_TOO_SHORT":
        return t.auth.errors.passwordShort;
      case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      case "USER_ALREADY_EXISTS":
        return t.auth.errors.userExists;
      default:
        return t.auth.errors.generic;
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const client = getBackendClient();
    if (!client) {
      setErrorMsg(t.auth.errors.unreachable);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "signup") {
        const res = await client.auth.signUp.email({
          email: email.trim(),
          password,
          name: name.trim() || email.split("@")[0] || "Family",
        });
        if (res.error) {
          setErrorMsg(mapAuthError(res.error.code, res.error.status));
          return;
        }
        // Sign in explicitly in case sign-up didn't auto-create session
        if (!res.data?.session) {
          const signInRes = await client.auth.signIn.email({
            email: email.trim(),
            password,
          });
          if (signInRes.error) {
            setErrorMsg(mapAuthError(signInRes.error.code, signInRes.error.status));
            return;
          }
        }
      } else {
        const res = await client.auth.signIn.email({
          email: email.trim(),
          password,
        });
        if (res.error) {
          setErrorMsg(mapAuthError(res.error.code, res.error.status));
          return;
        }
      }

      await refreshSession();
      setPassword("");
      closeAuthModal();
    } catch {
      setErrorMsg(t.auth.errors.unreachable);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[var(--color-line)] bg-white p-5 shadow-lg">
        <div className="flex items-start justify-between gap-2">
          <h2 id="auth-modal-title" className="text-base font-bold text-[#111827]">
            {mode === "signin" ? t.auth.signInTitle : t.auth.signUpTitle}
          </h2>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign in dialog"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#52525b] hover:bg-[#f4f4f1] hover:text-[#111827]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-[#f4f4f1] p-1">
          <button
            type="button"
            id="auth-tab-signin"
            onClick={() => {
              setMode("signin");
              setErrorMsg(null);
            }}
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
            onClick={() => {
              setMode("signup");
              setErrorMsg(null);
            }}
            className={`min-h-11 rounded-lg text-sm font-semibold transition-colors ${
              mode === "signup"
                ? "bg-white text-[#111827] shadow-xs"
                : "text-[#52525b]"
            }`}
          >
            {t.auth.tabSignUp}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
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
                type="text"
                autoComplete="name"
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
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--color-line)] bg-[#fafaf8] px-3 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1 block text-xs font-semibold text-[#3f3f46]"
            >
              {t.auth.passwordLabel}
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--color-line)] bg-[#fafaf8] px-3 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
            >
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            id="auth-submit-btn"
            disabled={submitting}
            className="flex min-h-11 w-full items-center justify-center rounded-lg bg-[#111827] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1f2937] disabled:opacity-60"
          >
            {submitting
              ? t.auth.submitting
              : mode === "signin"
                ? t.auth.submitSignIn
                : t.auth.submitSignUp}
          </button>
        </form>

        <p className="mt-3 text-center text-[11px] text-[#52525b]">
          {t.auth.guestNote}
        </p>
      </div>
    </div>
  );
}
