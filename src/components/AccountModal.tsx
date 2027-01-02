"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Eye, EyeOff, LogOut, Trash2, User, X } from "lucide-react";
import { interpolate } from "@/lib/i18n";
import { useSurvive72 } from "./Survive72Provider";

type AccountModalStep = "overview" | "confirm_delete";

export function AccountModal() {
  const { user, accountModalOpen, closeAccountModal, signOut, deleteAccount, t } =
    useSurvive72();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const submittingRef = useRef(false);

  const [step, setStep] = useState<AccountModalStep>("overview");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    submittingRef.current = submitting;
  }, [submitting]);

  const shouldOpen = accountModalOpen && Boolean(user);

  // Sync open state with native modal <dialog>.showModal() / .close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (shouldOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [shouldOpen]);

  // Put initial focus on the safe Cancel action when entering destructive confirmation
  useEffect(() => {
    if (shouldOpen && step === "confirm_delete") {
      cancelBtnRef.current?.focus();
    }
  }, [shouldOpen, step]);

  // Light-dismiss fallback for browsers without <dialog closedby="any"> (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof HTMLDialogElement === "undefined") return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (
        !submittingRef.current &&
        pressedOutside &&
        isOutside(e) &&
        dialog.open
      ) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  function resetFormState() {
    setStep("overview");
    setPassword("");
    setShowPassword(false);
    setErrorMsg(null);
    setSubmitting(false);
  }

  function handleDialogClose() {
    resetFormState();
    closeAccountModal();
  }

  function handleCancelEvent(e: React.SyntheticEvent<HTMLDialogElement>) {
    if (submitting) {
      e.preventDefault();
    }
  }

  function mapDeleteError(code?: string, retryAfter?: number): string {
    switch (code) {
      case "PASSWORD_REQUIRED":
        return t.account.errors.passwordRequired;
      case "INVALID_PASSWORD":
        return t.account.errors.invalidPassword;
      case "UNAUTHORIZED":
        return t.account.errors.unauthorized;
      case "RATE_LIMITED":
        return interpolate(t.account.errors.rateLimitedFormat, {
          seconds:
            typeof retryAfter === "number" &&
            Number.isFinite(retryAfter) &&
            retryAfter > 0
              ? Math.ceil(retryAfter)
              : 60,
        });
      case "UNREACHABLE":
      case "BACKEND_UNAVAILABLE":
        return t.account.errors.unreachable;
      default:
        return t.account.errors.generic;
    }
  }

  async function handleConfirmDelete(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || password.length === 0) return;

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const result = await deleteAccount(password);
      if (!result.ok) {
        setErrorMsg(mapDeleteError(result.errorCode, result.retryAfter));
        return;
      }
      resetFormState();
      dialogRef.current?.close();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    if (submitting) return;
    await signOut();
    dialogRef.current?.close();
  }

  return (
    <dialog
      ref={dialogRef}
      id="account-modal-dialog"
      aria-labelledby="account-modal-title"
      onCancel={handleCancelEvent}
      onClose={handleDialogClose}
      className="no-print m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-[var(--color-line)] bg-white p-0 shadow-2xl"
      {...({ closedby: submitting ? "none" : "any" } as Record<string, string>)}
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-2">
          <h1
            id="account-modal-title"
            className="text-base font-bold text-[#111827]"
          >
            {step === "confirm_delete"
              ? t.account.confirmTitle
              : t.account.modalTitle}
          </h1>
          <button
            type="button"
            id="account-close-btn"
            disabled={submitting}
            onClick={() => dialogRef.current?.close()}
            aria-label={t.account.closeLabel}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#52525b] hover:bg-[#f4f4f1] hover:text-[#111827] disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {step === "overview" ? (
          <div className="mt-4 space-y-4">
            {user && (
              <div className="flex items-center gap-3 rounded-xl border border-[var(--color-line)] bg-[#fafaf8] p-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[#0f766e]">
                  <User className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-medium text-[#52525b]">
                    {t.account.signedInAsLabel}
                  </div>
                  {user.name && (
                    <div className="truncate text-sm font-bold text-[#111827]">
                      {user.name}
                    </div>
                  )}
                  <div className="truncate font-mono text-xs text-[#3f3f46]">
                    {user.email}
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              id="account-modal-signout-btn"
              onClick={() => void handleSignOut()}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--color-line)] bg-white px-4 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#efeee9]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{t.account.signOutBtn}</span>
            </button>

            <div className="space-y-2.5 rounded-xl border border-red-200 bg-red-50/50 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-red-900">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.account.dangerHeading}</span>
              </div>
              <p className="text-xs leading-relaxed text-red-800">
                {t.account.dangerDesc}
              </p>
              <button
                type="button"
                id="account-delete-start-btn"
                onClick={() => {
                  setErrorMsg(null);
                  setPassword("");
                  setShowPassword(false);
                  setStep("confirm_delete");
                }}
                className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>{t.account.deleteStartBtn}</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirmDelete} className="mt-4 space-y-3.5">
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/70 p-3 text-xs leading-relaxed text-red-900">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-700"
                aria-hidden="true"
              />
              <p>{t.account.confirmWarning}</p>
            </div>

            <div>
              <label
                htmlFor="delete-account-password"
                className="mb-1 block text-xs font-semibold text-[#3f3f46]"
              >
                {t.account.currentPasswordLabel}
              </label>
              <div className="relative">
                <input
                  id="delete-account-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  enterKeyHint="done"
                  disabled={submitting}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[var(--color-line)] bg-[#fafaf8] py-2 pl-3 pr-11 text-sm text-[#111827] focus:border-[#111827] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  id="delete-account-toggle-password"
                  disabled={submitting}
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
                id="delete-account-error"
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {errorMsg}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                ref={cancelBtnRef}
                type="button"
                id="delete-account-cancel-btn"
                disabled={submitting}
                onClick={() => {
                  setErrorMsg(null);
                  setPassword("");
                  setShowPassword(false);
                  setStep("overview");
                }}
                className="flex min-h-11 flex-1 items-center justify-center rounded-lg border border-[var(--color-line)] bg-[#fafaf8] px-4 text-sm font-semibold text-[#111827] hover:bg-[#efeee9] disabled:opacity-60"
              >
                {t.account.cancelBtn}
              </button>
              <button
                type="submit"
                id="delete-account-confirm-btn"
                disabled={submitting || password.length === 0}
                className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>
                  {submitting
                    ? t.account.deletingBtn
                    : t.account.confirmDeleteBtn}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
