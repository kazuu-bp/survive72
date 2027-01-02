"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, KeyRound, LogIn } from "lucide-react";
import { useSurvive72 } from "@/components/Survive72Provider";
import { getBackendClient } from "@/lib/backendClient";
import { interpolate } from "@/lib/i18n";

interface ResetErrorShape {
  code?: string;
  status?: number;
  retryAfter?: number;
}

function ResetPasswordInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const { t, openAuthModal } = useSurvive72();

  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function mapResetError(error?: ResetErrorShape): string {
    if (!error) return t.auth.errors.generic;
    if (error.status === 0) return t.auth.errors.unreachable;
    if (error.code === "over_request_rate_limit" || error.status === 429) {
      const wait =
        typeof error.retryAfter === "number" &&
        Number.isFinite(error.retryAfter) &&
        error.retryAfter > 0
          ? Math.ceil(error.retryAfter)
          : 60;
      return interpolate(t.auth.errors.rateLimitedFormat, { seconds: wait });
    }
    switch (error.code) {
      case "INVALID_TOKEN":
        return t.auth.errors.invalidToken;
      case "TOKEN_EXPIRED":
        return t.auth.errors.tokenExpired;
      case "PASSWORD_TOO_SHORT":
        return t.auth.errors.passwordShort;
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
      const res = await client.auth.resetPassword({
        token,
        newPassword,
      });
      if (res.error) {
        setErrorMsg(mapResetError(res.error as ResetErrorShape));
        return;
      }
      setNewPassword("");
      setShowPassword(false);
      setDone(true);
    } catch {
      setErrorMsg(t.auth.errors.unreachable);
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <section
        id="reset-success-card"
        className="mx-auto max-w-md space-y-4 rounded-2xl border border-[var(--color-line)] bg-white p-6 text-center"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-[#111827]">
          {t.auth.resetSuccessTitle}
        </h1>
        <p className="text-sm text-[#52525b]">{t.auth.resetSuccessDesc}</p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            id="reset-open-signin-btn"
            onClick={openAuthModal}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#111827] px-5 text-sm font-semibold text-white hover:bg-[#1f2937]"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{t.auth.resetOpenSignInBtn}</span>
          </button>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-5 text-sm font-semibold text-[#111827] hover:bg-[#efeee9]"
          >
            {t.share.backHome}
          </Link>
        </div>
      </section>
    );
  }

  if (!token) {
    return (
      <section
        id="reset-missing-token"
        className="mx-auto max-w-md space-y-4 rounded-2xl border border-[var(--color-line)] bg-white p-6 text-center"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f4f4f1] text-[#52525b]">
          <KeyRound className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-[#111827]">
          {t.auth.resetMissingTokenTitle}
        </h1>
        <p className="text-sm text-[#52525b]">{t.auth.resetMissingTokenDesc}</p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            id="reset-missing-signin-btn"
            onClick={openAuthModal}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#111827] px-5 text-sm font-semibold text-white hover:bg-[#1f2937]"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{t.auth.resetOpenSignInBtn}</span>
          </button>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-5 text-sm font-semibold text-[#111827] hover:bg-[#efeee9]"
          >
            {t.share.backHome}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-md rounded-2xl border border-[var(--color-line)] bg-white p-6">
      <div className="flex items-center gap-2">
        <KeyRound className="h-5 w-5 text-[#52525b]" aria-hidden="true" />
        <h1 className="text-lg font-bold text-[#111827]">
          {t.auth.resetTitle}
        </h1>
      </div>
      <p className="mt-1 text-xs text-[#52525b]">{t.auth.resetDesc}</p>

      <form
        id="reset-password-form"
        onSubmit={handleSubmit}
        className="mt-4 space-y-3"
      >
        <div>
          <label
            htmlFor="reset-new-password"
            className="mb-1 block text-xs font-semibold text-[#3f3f46]"
          >
            {t.auth.resetNewPasswordLabel}
          </label>
          <div className="relative">
            <input
              id="reset-new-password"
              name="new-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              enterKeyHint="done"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--color-line)] bg-[#fafaf8] py-2 pl-3 pr-11 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
            />
            <button
              type="button"
              id="reset-toggle-password"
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
          id="reset-submit-btn"
          disabled={submitting}
          className="flex min-h-11 w-full items-center justify-center rounded-lg bg-[#111827] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1f2937] disabled:opacity-60"
        >
          {submitting ? t.auth.submitting : t.auth.resetSubmitBtn}
        </button>
      </form>
    </section>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <section className="mx-auto max-w-md rounded-2xl border border-[var(--color-line)] bg-white p-6 text-sm text-[#52525b]">
          …
        </section>
      }
    >
      <ResetPasswordInner />
    </Suspense>
  );
}
