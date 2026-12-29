"use client";

import { useSurvive72 } from "./Survive72Provider";

export function Footer() {
  const { t } = useSurvive72();

  return (
    <footer className="no-print border-t border-[var(--color-line)] bg-[#f7f6f2] py-4">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-[#52525b] sm:px-6">
        <span>{t.footer.tagline}</span>
        <span className="font-mono text-[11px]">{t.footer.privacy}</span>
      </div>
    </footer>
  );
}
