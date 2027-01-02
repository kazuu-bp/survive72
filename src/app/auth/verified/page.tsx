"use client";

import { useEffect } from "react";
import Link from "next/link";
import { CheckCircle2, LogIn } from "lucide-react";
import { useSurvive72 } from "@/components/Survive72Provider";

export default function EmailVerifiedPage() {
  const { t, user, refreshSession, openAuthModal } = useSurvive72();

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  return (
    <section
      id="auth-verified-card"
      className="mx-auto max-w-md space-y-4 rounded-2xl border border-[var(--color-line)] bg-white p-6 text-center"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
        <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
      </div>

      <h1 className="text-xl font-bold text-[#111827]">
        {t.auth.verifiedPageTitle}
      </h1>

      <p className="text-sm text-[#52525b]">
        {user ? t.auth.verifiedSignedInDesc : t.auth.verifiedPageDesc}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
        {user ? (
          <Link
            href="/plan"
            id="verified-go-plan-link"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#111827] px-5 text-sm font-semibold text-white hover:bg-[#1f2937]"
          >
            {t.auth.verifiedGoPlan}
          </Link>
        ) : (
          <button
            type="button"
            id="verified-signin-btn"
            onClick={openAuthModal}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#111827] px-5 text-sm font-semibold text-white hover:bg-[#1f2937]"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{t.auth.verifiedSignInBtn}</span>
          </button>
        )}

        <Link
          href="/?step=setup"
          id="verified-go-home-link"
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-5 text-sm font-semibold text-[#111827] hover:bg-[#efeee9]"
        >
          {t.auth.verifiedGoHome}
        </Link>
      </div>
    </section>
  );
}
