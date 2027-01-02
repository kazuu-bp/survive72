"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LogIn, LogOut, Play, ShieldCheck, User } from "lucide-react";
import { useSurvive72 } from "./Survive72Provider";

function HeaderNav({
  pathname,
  hasStarted,
  onSelectSetup,
}: {
  pathname: string;
  hasStarted: boolean;
  onSelectSetup: () => void;
}) {
  const searchParams = useSearchParams();
  const { t } = useSurvive72();

  const deepLinkedSetup =
    pathname === "/" &&
    Boolean(searchParams.get("fix") || searchParams.get("step") === "setup");
  const showNav = hasStarted || pathname !== "/" || deepLinkedSetup;

  if (!showNav) {
    return null;
  }

  const navItems = [
    { href: "/", label: t.nav.setup, active: pathname === "/", isPlay: false },
    {
      href: "/play",
      label: t.nav.play,
      active: pathname.startsWith("/play"),
      isPlay: true,
    },
    {
      href: "/plan",
      label: t.nav.plan,
      active: pathname.startsWith("/plan"),
      isPlay: false,
    },
  ];

  return (
    <nav
      id="step-nav"
      aria-label="Primary"
      className="order-3 flex w-full items-center justify-center gap-1 rounded-xl bg-[#efeee9] p-1 sm:order-2 sm:w-auto"
    >
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={item.href === "/" ? onSelectSetup : undefined}
          aria-current={item.active ? "page" : undefined}
          className={`flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors sm:flex-initial sm:text-sm ${
            item.active
              ? item.isPlay
                ? "bg-[#0f766e] text-white shadow-sm"
                : "bg-[#111827] text-white shadow-sm"
              : "text-[#52525b] hover:bg-white hover:text-[#111827]"
          }`}
        >
          {item.isPlay && (
            <Play className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
          )}
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}

export function Header() {
  const pathname = usePathname();
  const {
    lang,
    toggleLang,
    t,
    hasStarted,
    setHasStarted,
    user,
    signOut,
    openAuthModal,
  } = useSurvive72();

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[var(--color-line)] bg-[#f7f6f2]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
        <Link
          href="/"
          id="header-logo-link"
          aria-label={t.nav.returnIntroAria}
          onClick={() => {
            setHasStarted(false);
            if (typeof window !== "undefined") {
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
          className="flex min-h-11 items-center gap-2 text-base font-bold tracking-tight text-[#111827]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#111827] text-white">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>{t.appName}</span>
        </Link>

        <Suspense fallback={null}>
          <HeaderNav
            pathname={pathname}
            hasStarted={hasStarted}
            onSelectSetup={() => setHasStarted(true)}
          />
        </Suspense>

        <div className="order-2 flex items-center gap-1.5 sm:order-3">
          <button
            type="button"
            id="lang-toggle-btn"
            onClick={toggleLang}
            aria-label="Toggle language between English and Japanese"
            className="flex min-h-11 min-w-[60px] items-center justify-center rounded-lg border border-[var(--color-line)] bg-white px-2.5 font-mono text-xs font-semibold text-[#111827] transition-colors hover:bg-[#efeee9]"
          >
            {lang === "en" ? "日本語" : "EN"}
          </button>

          {user ? (
            <div className="flex items-center gap-1.5">
              <span
                className="hidden max-w-[140px] items-center gap-1 truncate rounded-lg border border-[var(--color-line)] bg-white px-2.5 py-2 text-xs font-medium text-[#111827] sm:inline-flex"
                title={user.email}
              >
                <User className="h-3.5 w-3.5 shrink-0 text-[#0f766e]" aria-hidden="true" />
                <span className="truncate">{user.name || user.email}</span>
              </span>
              <button
                type="button"
                id="sign-out-btn"
                onClick={() => void signOut()}
                className="flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--color-line)] bg-white px-3 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#efeee9]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t.nav.signOut}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              id="open-auth-btn"
              onClick={openAuthModal}
              className="flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--color-line)] bg-white px-3 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#efeee9]"
            >
              <LogIn className="h-3.5 w-3.5 text-[#52525b]" aria-hidden="true" />
              <span>{t.nav.signIn}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
