"use client";

import { CheckCircle2, CircleAlert, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type ToastVariant = "success" | "error";
type ToastMessage = { message: string; variant: ToastVariant };

const ToastContext = createContext<
  ((message: string, variant?: ToastVariant) => void) | null
>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = "success") => {
      if (timeout.current) clearTimeout(timeout.current);
      setToast({ message, variant });
      timeout.current = setTimeout(() => setToast(null), 4000);
    },
    [],
  );

  const dismissToast = useCallback(() => {
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = null;
    setToast(null);
  }, []);

  useEffect(
    () => () => {
      if (timeout.current) clearTimeout(timeout.current);
    },
    [],
  );

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {toast && (
        <div
          aria-live={toast.variant === "error" ? "assertive" : "polite"}
          className="fixed bottom-5 right-5 z-50 flex w-[min(92vw,420px)] items-start gap-3 rounded-2xl border bg-white p-4 shadow-xl shadow-slate-900/15"
          role={toast.variant === "error" ? "alert" : "status"}
        >
          {toast.variant === "success" ? (
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-emerald-600"
            />
          ) : (
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-rose-600"
            />
          )}
          <p
            className={`min-w-0 flex-1 text-sm font-medium ${
              toast.variant === "success" ? "text-slate-800" : "text-rose-800"
            }`}
          >
            {toast.message}
          </p>
          <button
            aria-label="Dismiss notification"
            className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            onClick={dismissToast}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const showToast = useContext(ToastContext);
  if (!showToast) {
    throw new Error("useToast must be used inside ToastProvider.");
  }
  return showToast;
}
