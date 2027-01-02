"use client";

import { ExternalLink, ShieldCheck } from "lucide-react";
import { useSurvive72 } from "./Survive72Provider";

const GITHUB_REPO_URL = "https://github.com/kazuu-bp/survive72";
const LICENSE_URL = "https://github.com/kazuu-bp/survive72/blob/main/LICENSE";

export function Footer() {
  const { t } = useSurvive72();

  return (
    <footer
      id="site-footer"
      className="no-print border-t border-[var(--color-line)] bg-[#f7f6f2] py-5"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-2 px-4 text-xs text-[#52525b] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="text-balance font-medium text-[#3f3f46]">
            {t.footer.disclaimer}
          </p>
          <p className="inline-flex items-start gap-1.5 font-mono text-[11px] text-[#52525b]">
            <ShieldCheck
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0f766e]"
              aria-hidden="true"
            />
            <span className="text-balance">{t.footer.privacy}</span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3 text-xs font-semibold">
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1 text-[#3f3f46] underline underline-offset-2 hover:text-[#111827]"
          >
            <span>{t.footer.githubLabel}</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href={LICENSE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1 text-[#3f3f46] underline underline-offset-2 hover:text-[#111827]"
          >
            <span>{t.footer.licenseLabel}</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
